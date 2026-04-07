const express = require('express');
const router = express.Router();
const db = require('../config/database');

// GET all products
router.get('/', (req, res) => {
  db.all("SELECT * FROM products", [], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json({
      data: rows,
      meta: {
        total: rows.length
      }
    });
  });
});

// GET single product
router.get('/:id', (req, res) => {
  const id = req.params.id;
  db.get("SELECT * FROM products WHERE id = ?", [id], (err, row) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (!row) {
      return res.status(404).json({ error: "Product not found" });
    }
    res.json({ data: row });
  });
});

// PATCH apply optimized price to a product
router.patch('/:id/apply-price', (req, res) => {
  const id = req.params.id;
  const { newPrice } = req.body;

  if (!newPrice || isNaN(parseFloat(newPrice))) {
    return res.status(400).json({ error: "Valid newPrice is required" });
  }

  db.get("SELECT * FROM products WHERE id = ?", [id], (err, row) => {
    if (err || !row) return res.status(404).json({ error: "Product not found" });

    const oldPrice = row.price;
    const price = parseFloat(newPrice);

    db.run(
      `UPDATE products SET price = ?, status = 'Healthy' WHERE id = ?`,
      [price, id],
      function(err) {
        if (err) return res.status(500).json({ error: err.message });

        // Emit WebSocket event
        if (req.io) {
          req.io.to(`product:${id}`).emit('price:updated', {
            productId: id,
            productName: row.name,
            oldPrice,
            newPrice: price,
            timestamp: new Date().toISOString()
          });
        }

        res.json({
          message: `Price updated for ${row.name}: $${oldPrice} → $${price.toFixed(2)}`,
          data: { ...row, price, status: 'Healthy' }
        });
      }
    );
  });
});

// POST trigger batch optimization
router.post('/batch-optimize', async (req, res) => {
  db.all("SELECT * FROM products", async (err, rows) => {
      if (err) return res.status(500).json({ error: "Database error" });
      
      const MLBridge = require('../services/mlBridge');
      
      const batchResults = [];
      for (const row of rows) {
          const mlResponse = await MLBridge.getElasticity(row.id, row.price, []);
          
          let newStatus = row.status;
          if (mlResponse.action && mlResponse.action.includes("Decrease")) {
             newStatus = 'Optimize';
          } else if (mlResponse.action && mlResponse.action.includes("Increase")) {
             newStatus = 'Healthy';
          }

          const recommendedPrice = mlResponse.recommended_price || row.price;

          // Actually update the product in the database
          await new Promise((resolve, reject) => {
            db.run(
              `UPDATE products SET status = ?, elasticity = ? WHERE id = ?`,
              [newStatus, mlResponse.elasticity || row.elasticity, row.id],
              (err) => err ? reject(err) : resolve()
            );
          });

          batchResults.push({ 
            id: row.id, 
            name: row.name,
            currentPrice: row.price,
            recommendedPrice, 
            newStatus,
            elasticity: mlResponse.elasticity || row.elasticity,
            action: mlResponse.action || 'Maintain'
          });
      }

      // Emit WebSocket event for batch completion
      if (req.io) {
        req.io.to('analytics').emit('batch:completed', {
          count: batchResults.length,
          timestamp: new Date().toISOString()
        });
      }

      res.json({
          message: `Successfully optimized ${batchResults.length} catalog items via AI Agents.`,
          data: batchResults
      });
  });
});

// POST trigger optimization (call ML service)
router.post('/:id/optimize', async (req, res) => {
  const id = req.params.id;
  db.get("SELECT * FROM products WHERE id = ?", [id], async (err, row) => {
      if (err || !row) return res.status(404).json({ error: "Product not found" });

      const MLBridge = require('../services/mlBridge');
      const mlResponse = await MLBridge.getElasticity(row.id, row.price, []);

      const recommendedPrice = mlResponse.recommended_price || row.price;
      const action = mlResponse.action || "Maintain";
      const confidence = mlResponse.confidence || 0.0;
      const elasticity = mlResponse.elasticity || row.elasticity || -1.0;

      // Emit WebSocket event for real-time update
      if (req.io) {
        req.io.to(`product:${id}`).emit('price:recommended', {
          productId: id,
          productName: row.name,
          currentPrice: row.price,
          recommendedPrice: parseFloat(recommendedPrice).toFixed(2),
          action: action,
          confidence: confidence,
          elasticity: elasticity,
          timestamp: new Date().toISOString()
        });
      }

      res.json({
          product: row,
          optimization: {
              recommendedPrice: recommendedPrice.toFixed(2),
              confidence: confidence,
              action: action,
              message: mlResponse.error
                ? `System default used: ML Service unreachable.`
                : `AI recommends new price $${recommendedPrice.toFixed(2)} based on dynamically calculated elasticity score of ${elasticity}`
          }
      });
  });
});

module.exports = router;
