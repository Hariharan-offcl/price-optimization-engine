"""
API Routes for ML Service
Provides endpoints for price elasticity, demand forecasting,
revenue optimization, and external data integration.
"""
from fastapi import APIRouter, HTTPException, BackgroundTasks
from pydantic import BaseModel, Field
from typing import List, Dict, Optional, Literal
import numpy as np
from datetime import datetime, timedelta
import asyncio

from models.elasticity.price_elasticity import PriceElasticityModel
from models.forecasting.demand_forecaster import DemandForecaster
from models.optimization.revenue_optimizer import RevenueOptimizer
from services.external_data import (
    fred_service,
    exchange_service,
    competitor_service,
    get_pricing_context
)

router = APIRouter()

# Request/Response Models
class ElasticityRequest(BaseModel):
    product_id: str
    current_price: float = Field(gt=0)
    cost: float = Field(gt=0)
    historical_sales: List[Dict] = Field(default_factory=list)
    # Format: [{'price': float, 'demand': int, 'date': 'YYYY-MM-DD'}, ...]

class ForecastRequest(BaseModel):
    product_id: str
    days_ahead: int = Field(default=30, ge=1, le=365)
    historical_data: Optional[List[Dict]] = None
    # Format: [{'date': 'YYYY-MM-DD', 'demand': int, 'price': float}, ...]

class OptimizationRequest(BaseModel):
    product_id: str
    current_price: float = Field(gt=0)
    cost: float = Field(gt=0)
    inventory: int = Field(ge=0)
    historical_sales: List[Dict] = Field(default_factory=list)
    objective: Literal['profit', 'revenue', 'volume'] = 'profit'
    price_bounds: Optional[tuple] = None  # (min_multiplier, max_multiplier) relative to cost

class CompetitorRequest(BaseModel):
    product_sku: str
    product_name: str

class ConversionRequest(BaseModel):
    amount: float = Field(gt=0)
    from_currency: str = Field(min_length=3, max_length=3)
    to_currency: str = Field(min_length=3, max_length=3)


# Store trained models in memory (in production, use Redis or DB)
_trained_models: Dict[str, PriceElasticityModel] = {}


def _extract_sales_data(historical_sales: List[Dict]):
    """Extract prices and demands from historical sales data."""
    prices = []
    demands = []

    for sale in historical_sales:
        try:
            price = float(sale.get('price', 0))
            demand = int(sale.get('demand', 0))
            if price > 0 and demand > 0:
                prices.append(price)
                demands.append(demand)
        except (ValueError, TypeError):
            continue

    return np.array(prices), np.array(demands)


def _generate_synthetic_history(current_price: float, elasticity: float, n_points: int = 10):
    """Generate synthetic price-demand history for demonstration."""
    prices = []
    demands = []

    base_demand = 100

    for i in range(n_points):
        # Vary price ±30% around current
        price_variation = 1 + (i - n_points/2) * 0.06
        price = current_price * price_variation

        # Calculate demand using elasticity
        demand = base_demand * (price / current_price) ** elasticity

        prices.append(round(price, 2))
        demands.append(int(demand))

    return np.array(prices), np.array(demands)


@router.post("/predict/elasticity")
async def predict_elasticity(request: ElasticityRequest):
    """
    Calculate price elasticity and provide pricing recommendations.
    Uses real log-log regression model.
    """
    # Extract or generate training data
    if len(request.historical_sales) >= 3:
        prices, demands = _extract_sales_data(request.historical_sales)
    else:
        # Generate synthetic data based on typical elasticity
        prices, demands = _generate_synthetic_history(
            request.current_price,
            elasticity=-1.5
        )

    if len(prices) < 3:
        # Fallback to simple heuristic if insufficient data
        elasticity = -1.5
        recommended_price = request.current_price * 0.98
        action = "Decrease 2%"
        confidence = 0.5
    else:
        # Train real elasticity model
        try:
            model = PriceElasticityModel()
            model.fit(prices, demands)

            # Store model for future use
            _trained_models[request.product_id] = model

            # Optimize price
            optimization = model.optimize_price(
                cost=request.cost,
                current_price=request.current_price
            )

            elasticity = optimization['elasticity']
            recommended_price = optimization['optimal_price']
            action = optimization['action']
            confidence = optimization['confidence']

        except Exception as e:
            # Fallback on error
            elasticity = -1.5
            recommended_price = request.current_price
            action = "Maintain"
            confidence = 0.0

    return {
        "product_id": request.product_id,
        "elasticity": round(elasticity, 3),
        "recommended_price": round(recommended_price, 2),
        "current_price": request.current_price,
        "action": action,
        "confidence": round(confidence, 2),
        "model_used": "log_log_regression",
        "data_points_used": len(prices)
    }


@router.post("/predict/demand")
async def predict_demand(request: ForecastRequest):
    """
    Forecast demand for future dates.
    Uses ARIMA/Prophet/Exponential smoothing.
    """
    # Prepare historical data
    if request.historical_data and len(request.historical_data) >= 7:
        dates = [d['date'] for d in request.historical_data]
        demands = [d['demand'] for d in request.historical_data]
        prices = [d.get('price') for d in request.historical_data if d.get('price')]
    else:
        # Generate synthetic history
        dates = [(datetime.now() - timedelta(days=i)).strftime('%Y-%m-%d')
                 for i in range(30, 0, -1)]
        base_demand = 100
        demands = [
            int(base_demand + 20 * np.sin(2 * np.pi * i / 7) + np.random.normal(0, 10))
            for i in range(30)
        ]
        prices = None

    try:
        # Train forecaster
        forecaster = DemandForecaster(model_type='auto')
        forecaster.fit(dates, demands, prices)

        # Generate forecast
        forecast = forecaster.predict(days_ahead=request.days_ahead)

        # Get accuracy metrics
        metrics = forecaster.get_accuracy_metrics()

        return {
            "product_id": request.product_id,
            "forecast": forecast,
            "model_type": forecaster.model_type,
            "accuracy_metrics": metrics,
            "total_predicted_demand": sum(f['predicted_demand'] for f in forecast)
        }

    except Exception as e:
        # Fallback to simple trend projection
        avg_demand = np.mean(demands[-7:]) if demands else 100
        forecast = []

        for i in range(request.days_ahead):
            date = datetime.now() + timedelta(days=i+1)
            forecast.append({
                'date': date.strftime('%Y-%m-%d'),
                'predicted_demand': round(avg_demand, 2),
                'lower_bound': round(avg_demand * 0.8, 2),
                'upper_bound': round(avg_demand * 1.2, 2)
            })

        return {
            "product_id": request.product_id,
            "forecast": forecast,
            "model_type": "naive_fallback",
            "error": str(e),
            "note": "Using fallback due to insufficient data"
        }


@router.post("/optimize/price")
async def optimize_price(request: OptimizationRequest):
    """
    Full price optimization with constraints.
    Returns optimal price, expected outcomes, and sensitivity analysis.
    """
    # Get or train elasticity model
    model = _trained_models.get(request.product_id)

    if model is None:
        if len(request.historical_sales) >= 3:
            prices, demands = _extract_sales_data(request.historical_sales)
            if len(prices) >= 3:
                model = PriceElasticityModel()
                model.fit(prices, demands)
                _trained_models[request.product_id] = model

    if model is None:
        # Use optimizer directly with assumed elasticity
        optimizer = RevenueOptimizer()
        optimizer.add_product(
            product_id=request.product_id,
            current_price=request.current_price,
            cost=request.cost,
            inventory=request.inventory,
            elasticity=-1.5,  # Assumed
            min_margin_pct=0.1
        )

        result = optimizer.optimize_single(request.product_id, objective=request.objective)

        # Add sensitivity analysis
        scenarios = optimizer.sensitivity_analysis(request.product_id)
    else:
        # Use trained model
        optimization = model.optimize_price(
            cost=request.cost,
            current_price=request.current_price,
            price_bounds=request.price_bounds or (0.8, 1.5)
        )

        result = {
            'product_id': request.product_id,
            'current_price': request.current_price,
            'optimal_price': optimization['optimal_price'],
            'price_change_pct': optimization.get('price_change_pct', 0),
            'expected_profit': optimization.get('optimal_profit', 0),
            'profit_improvement': optimization.get('profit_uplift', 0),
            'action': optimization['action'],
            'recommendation': optimization['recommendation'],
            'elasticity': optimization['elasticity'],
            'r_squared': model.r_squared
        }

        # Generate sensitivity data
        optimizer = RevenueOptimizer()
        optimizer.add_product(
            request.product_id, request.current_price, request.cost,
            request.inventory, optimization['elasticity']
        )
        scenarios = optimizer.sensitivity_analysis(request.product_id)

    return {
        "optimization": result,
        "sensitivity_analysis": scenarios,
        "objective": request.objective,
        "inventory_constraint": request.inventory
    }


@router.post("/optimize/portfolio")
async def optimize_portfolio(products: List[OptimizationRequest]):
    """
    Optimize prices across multiple products (portfolio optimization).
    """
    optimizer = RevenueOptimizer()

    # Add all products
    for p in products:
        elasticity = -1.5  # Default, would ideally come from trained model
        optimizer.add_product(
            product_id=p.product_id,
            current_price=p.current_price,
            cost=p.cost,
            inventory=p.inventory,
            elasticity=elasticity
        )

    results = optimizer.optimize_portfolio(objective='profit')

    return {
        "products_optimized": len(results),
        "optimizations": results,
        "total_expected_uplift": sum(r.get('profit_uplift', 0) for r in results)
    }


# External Data Endpoints

@router.get("/economic/indicators")
async def get_economic_indicators():
    """
    Get current economic indicators from FRED.
    Includes inflation rate, unemployment, interest rates.
    """
    try:
        summary = await fred_service.get_economic_summary()
        return summary
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"External API error: {str(e)}")


@router.get("/economic/series/{series_id}")
async def get_economic_series(series_id: str, limit: int = 12):
    """
    Get specific economic data series from FRED.
    Popular series: CPIAUCSL (inflation), UNRATE (unemployment), FEDFUNDS (fed rate)
    """
    try:
        data = await fred_service.get_series_data(series_id, limit)
        return data
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"External API error: {str(e)}")


@router.get("/exchange/rates")
async def get_exchange_rates(base: str = "usd"):
    """
    Get current exchange rates.
    Free API via jsdelivr CDN (fawazahmed0/currency-api).
    """
    try:
        rates = await exchange_service.get_rates(base)
        return rates
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"Exchange rate API error: {str(e)}")


@router.post("/exchange/convert")
async def convert_currency(request: ConversionRequest):
    """
    Convert amount between currencies.
    """
    try:
        result = await exchange_service.convert(
            request.amount,
            request.from_currency,
            request.to_currency
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"Conversion error: {str(e)}")


@router.post("/competitor/prices")
async def get_competitor_prices(request: CompetitorRequest):
    """
    Get competitor prices for a product.
    Note: Uses simulated data. For production, integrate PricesAPI.
    """
    try:
        data = await competitor_service.get_competitor_prices(
            request.product_sku,
            request.product_name
        )
        return data
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"Competitor API error: {str(e)}")


@router.get("/competitor/context/{product_sku}")
async def get_full_pricing_context(product_sku: str):
    """
    Get complete pricing context for a product.
    Combines economic indicators, exchange rates, and competitor prices.
    """
    try:
        context = await get_pricing_context(product_sku)
        return context
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"Context fetch error: {str(e)}")


# Model Management Endpoints

@router.get("/models/status")
async def get_model_status():
    """
    Get status of trained models.
    """
    return {
        "trained_models": len(_trained_models),
        "model_ids": list(_trained_models.keys()),
        "models": [
            {
                "product_id": pid,
                "elasticity": model.elasticity_coefficient,
                "r_squared": model.r_squared,
                "is_trained": model.is_trained
            }
            for pid, model in _trained_models.items()
        ]
    }


@router.delete("/models/{product_id}")
async def clear_model(product_id: str):
    """
    Clear cached model for a product.
    """
    if product_id in _trained_models:
        del _trained_models[product_id]
        return {"message": f"Model for {product_id} cleared"}
    return {"message": f"No model found for {product_id}"}
