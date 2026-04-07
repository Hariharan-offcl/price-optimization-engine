"""
Price Elasticity Model using log-log regression.
Formula: ln(Q) = α + ε·ln(P) + β·X
Where ε is the price elasticity of demand.
"""
import numpy as np
import pandas as pd
from sklearn.linear_model import LinearRegression
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import r2_score
import pickle
import os

class PriceElasticityModel:
    def __init__(self):
        self.model = None
        self.scaler = StandardScaler()
        self.is_trained = False
        self.elasticity_coefficient = None
        self.alpha = None
        self.r_squared = None

    def prepare_features(self, prices, demands, additional_features=None):
        """
        Prepare log-log features for elasticity calculation.

        Args:
            prices: Array of prices
            demands: Array of quantities demanded
            additional_features: Optional dict of other features (seasonality, promotions, etc.)

        Returns:
            X: Feature matrix (log prices + optional features)
            y: Target vector (log demands)
        """
        # Convert to numpy arrays and ensure positive values
        prices = np.array(prices)
        demands = np.array(demands)

        # Remove zero or negative values (can't take log)
        mask = (prices > 0) & (demands > 0)
        prices = prices[mask]
        demands = demands[mask]

        # Log transform
        log_prices = np.log(prices).reshape(-1, 1)
        log_demands = np.log(demands)

        # Add additional features if provided
        if additional_features:
            features_list = [log_prices]
            for feature_name, feature_values in additional_features.items():
                feature_values = np.array(feature_values)[mask]
                if np.any(feature_values <= 0):
                    # For non-positive features, don't log transform
                    features_list.append(feature_values.reshape(-1, 1))
                else:
                    features_list.append(np.log(feature_values).reshape(-1, 1))
            X = np.hstack(features_list)
        else:
            X = log_prices

        return X, log_demands, prices, demands

    def fit(self, prices, demands, additional_features=None):
        """
        Train the elasticity model.

        Args:
            prices: Historical prices
            demands: Historical demand quantities
            additional_features: Optional additional feature dict
        """
        if len(prices) < 3:
            raise ValueError("Need at least 3 data points to calculate elasticity")

        X, y, _, _ = self.prepare_features(prices, demands, additional_features)

        # Fit linear regression
        self.model = LinearRegression()
        self.model.fit(X, y)

        # Calculate metrics
        y_pred = self.model.predict(X)
        self.r_squared = r2_score(y, y_pred)

        # The first coefficient is always the price elasticity
        self.elasticity_coefficient = self.model.coef_[0]
        self.alpha = self.model.intercept_
        self.is_trained = True

        return self

    def predict(self, current_price, target_price=None):
        """
        Predict demand at a given price.

        Args:
            current_price: Current product price
            target_price: Optional price to predict demand for (default: current_price)

        Returns:
            dict with predicted demand, elasticity, and confidence
        """
        if not self.is_trained:
            raise RuntimeError("Model must be trained before prediction")

        if target_price is None:
            target_price = current_price

        # Predict log demand
        log_price = np.log(target_price)
        log_demand_pred = self.alpha + self.elasticity_coefficient * log_price
        predicted_demand = np.exp(log_demand_pred)

        # Calculate revenue at current and target price
        current_revenue = current_price * predicted_demand

        if target_price != current_price:
            target_revenue = target_price * predicted_demand
        else:
            target_revenue = current_revenue

        return {
            "elasticity": round(self.elasticity_coefficient, 3),
            "predicted_demand": round(predicted_demand, 2),
            "predicted_revenue": round(target_revenue, 2),
            "r_squared": round(self.r_squared, 3),
            "confidence": "high" if self.r_squared > 0.7 else "medium" if self.r_squared > 0.4 else "low"
        }

    def optimize_price(self, cost, current_price, price_bounds=(0.5, 2.0), steps=50):
        """
        Find optimal price to maximize profit.

        Args:
            cost: Unit cost
            current_price: Current price (for reference)
            price_bounds: Tuple of (min_multiplier, max_multiplier) relative to cost
            steps: Number of price points to evaluate

        Returns:
            dict with optimal price, expected profit, and recommendation
        """
        if not self.is_trained:
            raise RuntimeError("Model must be trained before optimization")

        # Generate price candidates
        min_price = cost * price_bounds[0]
        max_price = cost * price_bounds[1]
        prices = np.linspace(min_price, max_price, steps)

        # Calculate profit for each price
        profits = []
        for price in prices:
            result = self.predict(current_price, price)
            demand = result["predicted_demand"]
            profit = (price - cost) * demand
            profits.append(profit)

        profits = np.array(profits)
        optimal_idx = np.argmax(profits)
        optimal_price = prices[optimal_idx]
        optimal_profit = profits[optimal_idx]

        # Calculate current profit
        current_result = self.predict(current_price)
        current_profit = (current_price - cost) * current_result["predicted_demand"]

        # Determine action
        price_diff_pct = ((optimal_price - current_price) / current_price) * 100

        if abs(price_diff_pct) < 2:
            action = "Maintain"
            recommendation = f"Current price is optimal. Keep at ${current_price:.2f}"
        elif price_diff_pct > 0:
            action = f"Increase {abs(price_diff_pct):.1f}%"
            recommendation = f"Increase price to ${optimal_price:.2f} for +${optimal_profit - current_profit:.2f} profit"
        else:
            action = f"Decrease {abs(price_diff_pct):.1f}%"
            recommendation = f"Decrease price to ${optimal_price:.2f} for +${optimal_profit - current_profit:.2f} profit"

        return {
            "optimal_price": round(optimal_price, 2),
            "current_price": current_price,
            "optimal_profit": round(optimal_profit, 2),
            "current_profit": round(current_profit, 2),
            "profit_improvement": round(optimal_profit - current_profit, 2),
            "elasticity": self.elasticity_coefficient,
            "action": action,
            "recommendation": recommendation,
            "confidence": min(self.r_squared, 0.95)
        }

    def save(self, filepath):
        """Save model to disk."""
        if not self.is_trained:
            raise RuntimeError("Cannot save untrained model")

        model_data = {
            'model': self.model,
            'elasticity': self.elasticity_coefficient,
            'alpha': self.alpha,
            'r_squared': self.r_squared
        }

        os.makedirs(os.path.dirname(filepath), exist_ok=True)
        with open(filepath, 'wb') as f:
            pickle.dump(model_data, f)

    def load(self, filepath):
        """Load model from disk."""
        with open(filepath, 'rb') as f:
            model_data = pickle.load(f)

        self.model = model_data['model']
        self.elasticity_coefficient = model_data['elasticity']
        self.alpha = model_data['alpha']
        self.r_squared = model_data['r_squared']
        self.is_trained = True

        return self


# Example usage / testing
if __name__ == "__main__":
    # Sample data
    prices = [10, 12, 15, 18, 20, 22, 25]
    demands = [100, 85, 70, 60, 50, 45, 35]

    model = PriceElasticityModel()
    model.fit(prices, demands)

    print(f"Elasticity: {model.elasticity_coefficient:.3f}")
    print(f"R²: {self.r_squared:.3f}")

    prediction = model.predict(current_price=20)
    print(f"Prediction at $20: {prediction}")

    optimization = model.optimize_price(cost=8, current_price=20)
    print(f"Optimization: {optimization}")
