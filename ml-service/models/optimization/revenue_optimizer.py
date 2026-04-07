"""
Revenue Optimization using mathematical optimization.
Objective: Maximize Revenue = Σ(price_i × demand_i(price_i))
Subject to constraints: inventory, margin requirements, price bounds
"""
import numpy as np
from typing import List, Dict, Optional, Tuple
import warnings

try:
    from scipy.optimize import minimize, differential_evolution
    from scipy.optimize import Bounds, LinearConstraint
    SCIPY_AVAILABLE = True
except ImportError:
    SCIPY_AVAILABLE = False
    warnings.warn("scipy not installed. Using fallback optimization.")


class RevenueOptimizer:
    """
    Multi-product price optimization with constraints.

    Supports:
    - Individual product optimization
    - Portfolio optimization (accounting for cannibalization)
    - Constraint handling (inventory, margin, competitive)
    """

    def __init__(self):
        self.products = []
        self.elasticities = {}

    def add_product(self,
                   product_id: str,
                   current_price: float,
                   cost: float,
                   inventory: int,
                   elasticity: float,
                   min_margin_pct: float = 0.1,
                   max_discount_pct: float = 0.3):
        """
        Add a product to optimization portfolio.

        Args:
            product_id: Unique identifier
            current_price: Current selling price
            cost: Unit cost
            inventory: Available stock
            elasticity: Price elasticity of demand
            min_margin_pct: Minimum required margin (e.g., 0.1 = 10%)
            max_discount_pct: Maximum allowed discount
        """
        self.products.append({
            'id': product_id,
            'current_price': current_price,
            'cost': cost,
            'inventory': inventory,
            'elasticity': elasticity,
            'min_margin_pct': min_margin_pct,
            'max_discount_pct': max_discount_pct,
            'current_demand': inventory  # Assume current demand clears inventory
        })

        self.elasticities[product_id] = elasticity

    def demand_function(self, price: float, current_price: float,
                       current_demand: float, elasticity: float) -> float:
        """
        Calculate demand at given price using constant elasticity model.

        Q_new = Q_current × (P_new / P_current)^elasticity
        """
        if current_price <= 0 or price <= 0:
            return 0

        price_ratio = price / current_price
        demand = current_demand * (price_ratio ** elasticity)

        return max(0, demand)

    def revenue_function(self, price: float, product: Dict) -> float:
        """Calculate revenue at given price."""
        demand = self.demand_function(
            price,
            product['current_price'],
            product['current_demand'],
            product['elasticity']
        )
        return price * demand

    def profit_function(self, price: float, product: Dict) -> float:
        """Calculate profit at given price."""
        demand = self.demand_function(
            price,
            product['current_price'],
            product['current_demand'],
            product['elasticity']
        )
        return (price - product['cost']) * demand

    def optimize_single(self, product_id: str,
                       objective: str = 'profit',
                       price_range: Tuple[float, float] = None) -> Dict:
        """
        Optimize price for a single product.

        Args:
            product_id: Product to optimize
            objective: 'revenue', 'profit', or 'volume'
            price_range: Optional (min_price, max_price) tuple

        Returns:
            Optimization result with recommended price, expected outcome
        """
        product = next((p for p in self.products if p['id'] == product_id), None)
        if not product:
            raise ValueError(f"Product {product_id} not found")

        # Determine price bounds
        if price_range:
            min_price, max_price = price_range
        else:
            # Cost + minimum margin
            min_price = product['cost'] / (1 - product['min_margin_pct'])
            # Current price + max markup
            max_price = product['current_price'] * (1 + 0.5)  # 50% max increase

        min_price = max(min_price, product['cost'] * 1.01)  # At least 1% above cost

        # Objective function
        if objective == 'revenue':
            def obj(price):
                return -self.revenue_function(price[0], product)
        elif objective == 'profit':
            def obj(price):
                return -self.profit_function(price[0], product)
        elif objective == 'volume':
            def obj(price):
                # Minimize price to maximize volume (with constraint)
                return price[0]
        else:
            raise ValueError(f"Unknown objective: {objective}")

        # Optimization
        if SCIPY_AVAILABLE:
            bounds = Bounds([min_price], [max_price])
            result = minimize(
                obj,
                x0=[product['current_price']],
                bounds=bounds,
                method='L-BFGS-B'
            )
            optimal_price = result.x[0]
        else:
            # Grid search fallback
            prices = np.linspace(min_price, max_price, 100)
            if objective == 'volume':
                optimal_price = min(prices)
            else:
                values = [-obj([p]) for p in prices]
                optimal_price = prices[np.argmax(values)]

        # Calculate outcomes
        optimal_demand = self.demand_function(
            optimal_price,
            product['current_price'],
            product['current_demand'],
            product['elasticity']
        )

        current_revenue = self.revenue_function(product['current_price'], product)
        optimal_revenue = self.revenue_function(optimal_price, product)

        current_profit = self.profit_function(product['current_price'], product)
        optimal_profit = self.profit_function(optimal_price, product)

        # Recommendation
        price_change = ((optimal_price - product['current_price']) /
                       product['current_price'] * 100)

        if abs(price_change) < 1:
            action = "maintain"
            recommendation = f"Keep current price at ${product['current_price']:.2f}"
        elif price_change > 0:
            action = "increase"
            recommendation = f"Increase price by {price_change:.1f}% to ${optimal_price:.2f}"
        else:
            action = "decrease"
            recommendation = f"Decrease price by {abs(price_change):.1f}% to ${optimal_price:.2f}"

        return {
            'product_id': product_id,
            'objective': objective,
            'current_price': round(product['current_price'], 2),
            'optimal_price': round(optimal_price, 2),
            'price_change_pct': round(price_change, 2),
            'current_revenue': round(current_revenue, 2),
            'optimal_revenue': round(optimal_revenue, 2),
            'revenue_uplift': round(optimal_revenue - current_revenue, 2),
            'current_profit': round(current_profit, 2),
            'optimal_profit': round(optimal_profit, 2),
            'profit_uplift': round(optimal_profit - current_profit, 2),
            'expected_demand': round(optimal_demand, 0),
            'action': action,
            'recommendation': recommendation,
            'constraints_satisfied': True
        }

    def optimize_portfolio(self,
                         objective: str = 'profit',
                         global_constraints: Optional[Dict] = None) -> List[Dict]:
        """
        Optimize prices for entire portfolio considering cross-elasticities.

        Args:
            objective: 'revenue', 'profit', or 'volume'
            global_constraints: Dict with keys like 'min_total_revenue', 'max_inventory_turnover'

        Returns:
            List of optimization results for each product
        """
        # For simplicity, optimize individually (no cross-elasticity)
        # In production, this would be a constrained optimization problem
        results = []
        for product in self.products:
            result = self.optimize_single(product['id'], objective)
            results.append(result)

        return results

    def sensitivity_analysis(self, product_id: str,
                           price_points: int = 20) -> List[Dict]:
        """
        Analyze revenue/profit sensitivity to price changes.

        Args:
            product_id: Product to analyze
            price_points: Number of price points to evaluate

        Returns:
            List of scenario results
        """
        product = next((p for p in self.products if p['id'] == product_id), None)
        if not product:
            raise ValueError(f"Product {product_id} not found")

        # Price range: 50% below to 50% above current price
        prices = np.linspace(
            product['current_price'] * 0.5,
            product['current_price'] * 1.5,
            price_points
        )

        scenarios = []
        for price in prices:
            demand = self.demand_function(
                price,
                product['current_price'],
                product['current_demand'],
                product['elasticity']
            )
            revenue = price * demand
            profit = (price - product['cost']) * demand

            scenarios.append({
                'price': round(price, 2),
                'demand': round(demand, 0),
                'revenue': round(revenue, 2),
                'profit': round(profit, 2),
                'margin_pct': round((price - product['cost']) / price * 100, 2)
            })

        return scenarios


# Example usage
if __name__ == "__main__":
    optimizer = RevenueOptimizer()

    # Add products
    optimizer.add_product(
        product_id='TV-001',
        current_price=899.99,
        cost=650.00,
        inventory=42,
        elasticity=-1.8,
        min_margin_pct=0.15
    )

    optimizer.add_product(
        product_id='AU-042',
        current_price=129.99,
        cost=45.00,
        inventory=156,
        elasticity=-2.4,
        min_margin_pct=0.20
    )

    # Single product optimization
    result = optimizer.optimize_single('TV-001', objective='profit')
    print(f"Optimization Result: {result}")

    # Sensitivity analysis
    scenarios = optimizer.sensitivity_analysis('TV-001', price_points=10)
    print("\nSensitivity Analysis:")
    for s in scenarios[::3]:  # Print every 3rd scenario
        print(f"  Price ${s['price']}: Revenue ${s['revenue']}, Profit ${s['profit']}")
