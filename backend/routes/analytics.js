const express = require('express');
const router = express.Router();
const db = require('../config/database');

// Mock data for analytics
const revenueData6M = [
  { name: 'Jan', revenue: 45000, margin: 12000 },
  { name: 'Feb', revenue: 52000, margin: 15000 },
  { name: 'Mar', revenue: 48000, margin: 14000 },
  { name: 'Apr', revenue: 61000, margin: 18000 },
  { name: 'May', revenue: 55000, margin: 16000 },
  { name: 'Jun', revenue: 67000, margin: 20000 },
];

const revenueDataYTD = [
  { name: 'Jan', revenue: 45000, margin: 12000 },
  ...revenueData6M.slice(1),
  { name: 'Jul', revenue: 72000, margin: 22000 },
  { name: 'Aug', revenue: 69000, margin: 21000 },
  { name: 'Sep', revenue: 81000, margin: 26000 },
];

const elasticityData = [
  { price: 10, demand: 100, prod: 'Gadget A' },
  { price: 15, demand: 85, prod: 'Gadget A' },
  { price: 20, demand: 70, prod: 'Gadget A' },
  { price: 25, demand: 55, prod: 'Gadget A' },
  { price: 30, demand: 40, prod: 'Gadget A' },
  { price: 12, demand: 95, prod: 'Gadget B' },
  { price: 18, demand: 80, prod: 'Gadget B' },
  { price: 22, demand: 65, prod: 'Gadget B' },
  { price: 28, demand: 45, prod: 'Gadget B' },
];

router.get('/dashboard', (req, res) => {
  res.json({
      metrics: {
          totalRevenue: { value: "$42,889.00", change: 12.4, isPositive: true },
          grossMargin: { value: "38.5%", change: 2.1, isPositive: true },
          avgConversion: { value: "4.25%", change: 0.8, isPositive: false },
          optimalPriceHealth: { value: "84%", change: 5.2, isPositive: true }
      }
  });
});

router.get('/revenue', (req, res) => {
  const range = req.query.range || '6M';
  res.json({
      data: range === 'YTD' ? revenueDataYTD : revenueData6M
  });
});

router.get('/elasticity', (req, res) => {
  res.json({
      data: elasticityData
  });
});

// Competitor comparison data
router.get('/competitors', (req, res) => {
  const competitors = [
    {
      id: 1,
      name: 'Amazon',
      products: [
        { sku: 'TV-001', productName: 'UltraHD Smart TV', theirPrice: 879.99, ourPrice: 899.99, diff: -2.2 },
        { sku: 'AU-042', productName: 'Wireless Earbuds X', theirPrice: 119.99, ourPrice: 129.99, diff: -7.7 },
        { sku: 'PC-991', productName: 'Pro-Gaming Mouse', theirPrice: 84.99, ourPrice: 79.99, diff: 6.2 },
        { sku: 'SH-202', productName: 'Smart Home Hub', theirPrice: 189.99, ourPrice: 199.99, diff: -5.0 },
      ]
    },
    {
      id: 2,
      name: 'Best Buy',
      products: [
        { sku: 'TV-001', productName: 'UltraHD Smart TV', theirPrice: 919.99, ourPrice: 899.99, diff: 2.2 },
        { sku: 'AU-042', productName: 'Wireless Earbuds X', theirPrice: 139.99, ourPrice: 129.99, diff: 7.7 },
        { sku: 'PC-991', productName: 'Pro-Gaming Mouse', theirPrice: 74.99, ourPrice: 79.99, diff: -6.2 },
        { sku: 'SH-202', productName: 'Smart Home Hub', theirPrice: 209.99, ourPrice: 199.99, diff: 5.0 },
      ]
    },
    {
      id: 3,
      name: 'Walmart',
      products: [
        { sku: 'TV-001', productName: 'UltraHD Smart TV', theirPrice: 849.99, ourPrice: 899.99, diff: -5.6 },
        { sku: 'AU-042', productName: 'Wireless Earbuds X', theirPrice: 124.99, ourPrice: 129.99, diff: -3.8 },
        { sku: 'PC-991', productName: 'Pro-Gaming Mouse', theirPrice: 82.99, ourPrice: 79.99, diff: 3.7 },
        { sku: 'SH-202', productName: 'Smart Home Hub', theirPrice: 194.99, ourPrice: 199.99, diff: -2.5 },
      ]
    }
  ];

  res.json({ data: competitors });
});

// Price history for analytics
router.get('/price-history', (req, res) => {
  // Generate mock price history for each product
  const history = [
    { month: 'Oct', 'TV-001': 949.99, 'AU-042': 149.99, 'PC-991': 89.99, 'SH-202': 219.99 },
    { month: 'Nov', 'TV-001': 929.99, 'AU-042': 139.99, 'PC-991': 84.99, 'SH-202': 209.99 },
    { month: 'Dec', 'TV-001': 899.99, 'AU-042': 129.99, 'PC-991': 79.99, 'SH-202': 199.99 },
    { month: 'Jan', 'TV-001': 919.99, 'AU-042': 134.99, 'PC-991': 82.99, 'SH-202': 204.99 },
    { month: 'Feb', 'TV-001': 909.99, 'AU-042': 129.99, 'PC-991': 79.99, 'SH-202': 199.99 },
    { month: 'Mar', 'TV-001': 899.99, 'AU-042': 129.99, 'PC-991': 79.99, 'SH-202': 199.99 },
  ];

  // Category breakdown for analytics
  const categoryBreakdown = [
    { category: 'Electronics', revenue: 37799, products: 1, avgMargin: 27.8 },
    { category: 'Audio', revenue: 20278, products: 1, avgMargin: 65.4 },
    { category: 'Computing', revenue: 7119, products: 1, avgMargin: 68.8 },
    { category: 'Home', revenue: 6199, products: 1, avgMargin: 40.0 },
  ];

  // Demand forecast (mock)
  const demandForecast = [
    { day: 'Mon', forecast: 142, actual: 138 },
    { day: 'Tue', forecast: 156, actual: 151 },
    { day: 'Wed', forecast: 148, actual: 155 },
    { day: 'Thu', forecast: 163, actual: 160 },
    { day: 'Fri', forecast: 189, actual: 192 },
    { day: 'Sat', forecast: 210, actual: null },
    { day: 'Sun', forecast: 195, actual: null },
  ];

  res.json({ 
    priceHistory: history,
    categoryBreakdown,
    demandForecast
  });
});

module.exports = router;
