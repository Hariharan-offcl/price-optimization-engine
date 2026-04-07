const express = require('express');
const router = express.Router();
const db = require('../config/database');
const crypto = require('crypto');

function calculateZTest(controlConversions, controlVisitors, variantConversions, variantVisitors) {
  if (controlVisitors === 0 || variantVisitors === 0) return { zScore: 0, pValue: 1, significant: false };
  const p1 = controlConversions / controlVisitors;
  const p2 = variantConversions / variantVisitors;
  const p = (controlConversions + variantConversions) / (controlVisitors + variantVisitors);
  const se = Math.sqrt(p * (1 - p) * (1/controlVisitors + 1/variantVisitors));
  if (se === 0) return { zScore: 0, pValue: 1, significant: false };
  const zScore = (p2 - p1) / se;
  const pValue = 2 * (1 - normalCDF(Math.abs(zScore)));
  return { zScore: zScore.toFixed(4), pValue: pValue.toFixed(4), significant: pValue < 0.05 };
}

function normalCDF(x) {
  const a1 = 0.254829592, a2 = -0.284496736, a3 = 1.421413741;
  const a4 = -1.453152027, a5 = 1.061405429, p = 0.3275911;
  const sign = x < 0 ? -1 : 1;
  const absX = Math.abs(x) / Math.sqrt(2);
  const t = 1 / (1 + p * absX);
  const y = 1 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-absX * absX);
  return 0.5 * (1 + sign * y);
}

db.run(`CREATE TABLE IF NOT EXISTS ab_tests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  description TEXT,
  product_id INTEGER,
  status TEXT DEFAULT 'draft',
  control_price REAL NOT NULL,
  variant_price REAL NOT NULL,
  control_visitors INTEGER DEFAULT 0,
  control_conversions INTEGER DEFAULT 0,
  variant_visitors INTEGER DEFAULT 0,
  variant_conversions INTEGER DEFAULT 0,
  start_date TEXT,
  end_date TEXT,
  min_sample_size INTEGER DEFAULT 100,
  winner TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
)`);

router.get('/', (req, res) => {
  db.all(`SELECT * FROM ab_tests ORDER BY created_at DESC`, [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    const tests = rows.map(row => {
      const controlRate = row.control_visitors > 0 ? (row.control_conversions / row.control_visitors * 100).toFixed(2) : 0;
      const variantRate = row.variant_visitors > 0 ? (row.variant_conversions / row.variant_visitors * 100).toFixed(2) : 0;
      const stats = calculateZTest(row.control_conversions, row.control_visitors, row.variant_conversions, row.variant_visitors);
      return { ...row, controlConversionRate: parseFloat(controlRate), variantConversionRate: parseFloat(variantRate), stats };
    });
    res.json({ data: tests });
  });
});

router.post('/', (req, res) => {
  const { name, description, product_id, control_price, variant_price } = req.body;
  if (!name || !control_price || !variant_price) {
    return res.status(400).json({ error: "Name, control_price, and variant_price are required" });
  }
  db.run(`INSERT INTO ab_tests (name, description, product_id, control_price, variant_price, status)
    VALUES (?, ?, ?, ?, ?, 'draft')`, [name, description, product_id, control_price, variant_price], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.status(201).json({ message: "A/B test created", data: { id: this.lastID, name, status: 'draft' } });
  });
});

router.post('/:id/start', (req, res) => {
  const id = req.params.id;
  db.run(`UPDATE ab_tests SET status = 'running', start_date = ? WHERE id = ? AND status = 'draft'`,
    [new Date().toISOString(), id], function(err) {
      if (err) return res.status(500).json({ error: err.message });
      if (this.changes === 0) return res.status(400).json({ error: "Test not found or not in draft" });
      res.json({ message: "A/B test started", data: { id, status: 'running' } });
    });
});

router.post('/:id/stop', (req, res) => {
  const id = req.params.id;
  db.get(`SELECT * FROM ab_tests WHERE id = ?`, [id], (err, row) => {
    if (err || !row) return res.status(404).json({ error: "Test not found" });
    const controlRate = row.control_visitors > 0 ? row.control_conversions / row.control_visitors : 0;
    const variantRate = row.variant_visitors > 0 ? row.variant_conversions / row.variant_visitors : 0;
    const stats = calculateZTest(row.control_conversions, row.control_visitors, row.variant_conversions, row.variant_visitors);
    const winner = stats.significant ? (variantRate > controlRate ? 'variant' : 'control') : null;
    db.run(`UPDATE ab_tests SET status = 'completed', end_date = ?, winner = ? WHERE id = ?`, [new Date().toISOString(), winner, id], function(err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ message: "A/B test completed", data: { id, status: 'completed', winner, stats } });
    });
  });
});

module.exports = router;
