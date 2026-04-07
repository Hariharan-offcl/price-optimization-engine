const axios = require('axios');

const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://localhost:8000/ml';

class MLBridge {
    static async getElasticity(productId, currentPrice, historicalSales = [], cost = null) {
        try {
            const response = await axios.post(`${ML_SERVICE_URL}/predict/elasticity`, {
                product_id: String(productId),
                current_price: parseFloat(currentPrice),
                cost: parseFloat(cost || currentPrice * 0.7),
                historical_sales: historicalSales || []
            });
            return response.data;
        } catch (error) {
            console.error('ML Service Error [Elasticity]:', error.message);
            // Fallback logic if ML service is down
            return {
                product_id: productId,
                elasticity: -1.0,
                recommended_price: currentPrice,
                action: "Maintain",
                confidence: 0.0,
                error: "ML Service unavailable"
            };
        }
    }

    static async getDemandForecast(productId, daysAhead = 30) {
        try {
            const response = await axios.post(`${ML_SERVICE_URL}/predict/demand`, {
                product_id: productId,
                days_ahead: daysAhead
            });
            return response.data;
        } catch (error) {
            console.error('ML Service Error [Demand]:', error.message);
            return null;
        }
    }
}

module.exports = MLBridge;
