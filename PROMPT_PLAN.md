# Price Optimization Engine - Development Prompt Plan

This document contains sequential prompts to guide the development of the entire project.

---

## Phase 1: Project Setup & Infrastructure

### Prompt 1.1: Initialize Project Structure
```
Create the complete directory structure for the Price Optimization Engine project:
- Set up frontend/ folder with React + Vite configuration
- Set up backend/ folder with Express.js setup
- Set up ml-service/ folder with Python FastAPI structure
- Set up infrastructure/ folder with Docker configs
- Create docker-compose.yml with PostgreSQL, MongoDB, Redis services
- Set up environment configuration files (.env.example)
```

### Prompt 1.2: Database Schema Design
```
Design and implement database schemas for:
PostgreSQL:
- Products table (id, sku, name, base_price, cost, inventory, category)
- PriceHistory table (id, product_id, old_price, new_price, reason, timestamp)
- Users table (id, email, role, created_at)
- PricingRules table (id, product_id, min_price, max_price, margin_target)

MongoDB:
- Analytics collection (sales_data, customer_behavior, forecasts)
- CompetitorPrices collection (competitor, product, price, timestamp)
- ABTests collection (test_id, variant_a, variant_b, results, status)

Include migrations and seed data.
```

### Prompt 1.3: Docker Configuration
```
Create Docker and docker-compose setup:
- Dockerfile.frontend: Multi-stage React build
- Dockerfile.backend: Node.js production image
- Dockerfile.ml: Python FastAPI with ML dependencies
- docker-compose.yml: All services with networking
- Add health checks and restart policies
- Configure volumes for data persistence
```

---

## Phase 2: Backend API Development

### Prompt 2.1: Core Express Setup
```
Build the Express.js backend foundation:
- Initialize Express with middleware (cors, helmet, compression)
- Set up Winston logger with file rotation
- Implement JWT authentication middleware
- Create error handling middleware with custom error classes
- Set up rate limiting with Redis
- Configure database connections (PostgreSQL + MongoDB)
- Create base route structure
```

### Prompt 2.2: Product Management API
```
Implement CRUD API for products:
- GET /api/products - Paginated list with filters
- GET /api/products/:id - Product details
- POST /api/products - Create product
- PUT /api/products/:id - Update product
- DELETE /api/products/:id - Delete product
- GET /api/products/:id/price-history - Historical prices
- Include input validation using Joi
- Add unit tests with Jest
```

### Prompt 2.3: Pricing Engine Service
```
Build the pricing optimization service:
- Create PricingEngine class with optimization methods
- Implement pricing rules engine (min/max constraints, margin targets)
- Create service layer for ML model communication
- POST /api/products/:id/optimize - Trigger optimization
- POST /api/bulk/optimize - Bulk optimization endpoint
- Implement job queue with Bull for async processing
- Add price change validation and approval workflow
```

### Prompt 2.4: Analytics API
```
Build analytics endpoints:
- GET /api/analytics/dashboard - Aggregate metrics
- GET /api/analytics/revenue - Revenue trends with date range
- GET /api/analytics/elasticity - Price elasticity data
- GET /api/analytics/price-impact - What-if analysis
- Implement caching layer with Redis for expensive queries
- Add data aggregation pipelines for MongoDB
```

### Prompt 2.5: Competitor Price Tracking API
```
Implement competitor monitoring:
- POST /api/competitors - Add competitor
- GET /api/competitors/:id/prices - Fetch prices
- POST /api/competitors/track - Track product
- GET /api/competitors/price-gaps - Comparison report
- Create scraper service (using Puppeteer/Playwright)
- Implement scheduled jobs for price scraping
- Add price change alert system
```

### Prompt 2.6: A/B Testing API
```
Build statistical A/B testing framework:
- POST /api/ab-tests - Create test (define variants)
- GET /api/ab-tests/:id/results - Calculate metrics
- Implement statistical significance calculation (t-test, chi-square)
- POST /api/ab-tests/:id/start/stop - Control tests
- POST /api/ab-tests/:id/apply - Deploy winner
- Add confidence interval calculations
```

### Prompt 2.7: WebSocket Implementation
```
Add real-time communication:
- Set up Socket.io server
- Implement event handlers for price updates
- Create room-based subscriptions (per product)
- Add authentication for WebSocket connections
- Emit events: price.updated, competitor.changed, alert.triggered
```

---

## Phase 3: ML Service (Python)

### Prompt 3.1: ML Service API Structure
```
Set up Python FastAPI ML service:
- Create FastAPI app with proper structure
- Implement health check endpoint
- Add CORS and middleware configuration
- Set up connection to PostgreSQL and Redis
- Create Pydantic schemas for API requests/responses
- Add async route handlers
```

### Prompt 3.2: Price Elasticity Model
```
Implement price elasticity calculation:
- Create PriceElasticityModel class
- Implement log-log regression: ln(quantity) = α + ε·ln(price)
- Add Bayesian regression with PyMC or scipy
- Handle edge cases (insufficient data, outliers)
- API endpoint: POST /ml/predict/elasticity
- Include confidence intervals in response
- Save trained models to disk/S3
```

### Prompt 3.3: Demand Forecasting
```
Build demand forecasting system:
- Implement ARIMA/SARIMA models using statsmodels
- Add Prophet for trend + seasonality
- Create ensemble method combining models
- API: POST /ml/predict/demand (product_id, days_ahead)
- Add model training pipeline with cross-validation
- Implement forecast accuracy metrics (MAPE, RMSE)
- Schedule automatic retraining
```

### Prompt 3.4: Reinforcement Learning Agent
```
Create RL-based pricing agent:
- Define environment: state (inventory, demand, competitor_price, time)
- Define actions: price adjustment levels
- Define reward function: revenue - stockout_penalty - holding_cost
- Implement DQN agent using PyTorch/TensorFlow
- Create replay buffer and training loop
- API: POST /ml/rl/recommend for live recommendations
- Add experience collection from real sales data
```

### Prompt 3.5: Customer Segmentation
```
Implement segmentation for personalized pricing:
- Create RFM analysis (Recency, Frequency, Monetary)
- Implement K-means clustering
- Add customer lifetime value prediction
- API: POST /ml/segment/customers
- Generate segment profiles and pricing recommendations
- Visualize segments (export for frontend)
```

### Prompt 3.6: Revenue Optimization
```
Build mathematical optimization module:
- Implement revenue maximization: max Σ(price × demand(price))
- Add constraints (inventory, price bounds, margin requirements)
- Use scipy.optimize for convex optimization
- Implement genetic algorithm for complex constraints
- API: POST /ml/optimize/price
- Handle multi-product optimization with cannibalization effects
```

### Prompt 3.7: Model Training Pipeline
```
Create automated training system:
- data_preparation.py: ETL from PostgreSQL/MongoDB
- train_elasticity.py: Batch training for all products
- train_forecast.py: Time series model training
- train_rl_agent.py: RL agent training with simulation
- Add model versioning and experiment tracking (MLflow)
- Implement A/B testing for model comparison
- Create training scheduler with Celery
```

---

## Phase 4: Frontend Development

### Prompt 4.1: React Project Setup
```
Set up React frontend with Vite:
- Initialize Vite + React project
- Configure Redux Toolkit store structure
- Set up Material-UI or Tailwind CSS
- Add React Router for navigation
- Configure Axios for API calls
- Set up Socket.io client for WebSocket
- Create folder structure (components, pages, hooks, services)
```

### Prompt 4.2: Authentication & Layout
```
Build auth system and main layout:
- Create Login/Register pages with JWT
- Implement protected routes
- Build main layout with Sidebar + Navbar
- Add responsive navigation
- Create theme switcher (light/dark)
- Add loading states and error boundaries
```

### Prompt 4.3: Pricing Dashboard
```
Create pricing management interface:
- Product list with current prices (DataTable)
- Inline price editing with validation
- Price history chart (Recharts)
- "Optimize Price" button triggering ML service
- Bulk actions (select multiple products)
- Price recommendation display with confidence
- Filters and search functionality
```

### Prompt 4.4: Analytics Dashboard
```
Build analytics visualization:
- KPI cards (Revenue, Margin, Conversion Rate)
- Revenue trend chart (time series)
- Demand forecast visualization
- Price elasticity scatter plot
- Heatmap for price-performance analysis
- Date range picker for custom reports
- Export to CSV/Excel functionality
```

### Prompt 4.5: Competitor Watch Dashboard
```
Create competitor monitoring UI:
- Competitor list with tracked products
- Price comparison table
- Price gap analysis chart
- Alert configuration panel
- Price history comparison (multi-line chart)
- Add competitor modal with URL scraping setup
```

### Prompt 4.6: A/B Testing Interface
```
Build A/B testing dashboard:
- Active tests list with status
- Create test wizard (select product, define variants)
- Real-time results display
- Statistical significance indicator
- Confidence interval visualization
- Apply winner button
- Historical test archive
```

### Prompt 4.7: Real-time Updates
```
Implement WebSocket integration:
- Create useWebSocket hook
- Subscribe to price update events
- Show toast notifications for price changes
- Real-time competitor price alerts
- Update charts automatically on new data
- Handle reconnection logic
```

---

## Phase 5: Integration & Testing

### Prompt 5.1: Backend-ML Integration
```
Connect Express backend to Python ML service:
- Create MLBridge service in backend
- Implement HTTP client for FastAPI
- Add retry logic and circuit breaker
- Handle ML service unavailability gracefully
- Create fallback pricing rules when ML is down
- Add request/response logging
```

### Prompt 5.2: Frontend-Backend Integration
```
Connect frontend to all APIs:
- Create pricingService.js with all API calls
- Implement React Query for caching
- Add optimistic updates for price changes
- Error handling with user-friendly messages
- Loading states for all async operations
- Form validation matching backend rules
```

### Prompt 5.3: End-to-End Testing
```
Create comprehensive test suite:
- Backend: Unit tests (Jest) for controllers and services
- Backend: Integration tests for API endpoints
- ML: Unit tests for model predictions
- Frontend: Component tests (React Testing Library)
- E2E: Cypress tests for critical user flows
- Performance: Load testing for pricing API
```

---

## Phase 6: Deployment & DevOps

### Prompt 6.1: CI/CD Pipeline
```
Set up GitHub Actions:
- Workflow for backend testing and linting
- Workflow for frontend build and test
- Workflow for ML service testing
- Docker image building and pushing to registry
- Automated deployment to staging
- Security scanning (npm audit, safety check)
```

### Prompt 6.2: Production Deployment
```
Prepare production deployment:
- Kubernetes manifests (deployments, services, ingress)
- Configure environment variables for production
- Set up SSL certificates
- Configure monitoring with Prometheus
- Set up log aggregation
- Database backup strategy
- Create deployment runbook
```

### Prompt 6.3: Documentation
```
Complete project documentation:
- API documentation (OpenAPI/Swagger)
- ML model documentation
- Architecture decision records (ADRs)
- User guide for pricing managers
- Developer onboarding guide
- Troubleshooting playbook
```

---

## Development Order Recommendation

### Sprint 1-2: Foundation
1. Project structure + Docker setup
2. Database schemas
3. Basic Express API (Products CRUD)
4. React setup + Layout

### Sprint 3-4: Core Pricing
1. ML service structure
2. Price elasticity model
3. Pricing engine service
4. Pricing dashboard

### Sprint 5-6: Intelligence
1. Demand forecasting
2. RL pricing agent
3. Analytics API
4. Analytics dashboard

### Sprint 7-8: Advanced Features
1. Competitor tracking
2. A/B testing system
3. Customer segmentation
4. Real-time updates

### Sprint 9-10: Production
1. Integration testing
2. Performance optimization
3. CI/CD pipeline
4. Deployment

---

## Technology Dependencies Graph

```
Infrastructure (Docker, DBs)
    ↓
Backend Express
    ↓
    ├── ML Service (FastAPI)
    │       ├── scikit-learn
    │       ├── Prophet
    │       └── PyTorch
    ↓
Frontend React
    ├── Redux Toolkit
    ├── Recharts
    └── Socket.io-client
```

Start from bottom to top for development.
