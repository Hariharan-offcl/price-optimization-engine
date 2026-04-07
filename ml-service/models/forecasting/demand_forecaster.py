"""
Demand Forecasting Model using ARIMA and optional Prophet.
Supports seasonal decomposition and multi-step forecasting.
"""
import numpy as np
import pandas as pd
from datetime import datetime, timedelta
import warnings

try:
    from statsmodels.tsa.arima.model import ARIMA
    from statsmodels.tsa.holtwinters import ExponentialSmoothing
    STATSMODELS_AVAILABLE = True
except ImportError:
    STATSMODELS_AVAILABLE = False
    warnings.warn("statsmodels not installed. Using fallback forecasting.")

try:
    from prophet import Prophet
    PROPHET_AVAILABLE = True
except ImportError:
    PROPHET_AVAILABLE = False


class DemandForecaster:
    def __init__(self, model_type='auto'):
        """
        Initialize forecaster.

        Args:
            model_type: 'arima', 'prophet', 'exponential', or 'auto' (picks best)
        """
        self.model_type = model_type
        self.model = None
        self.history = None
        self.fitted_model = None

    def prepare_data(self, dates, demands, prices=None):
        """
        Prepare time series data.

        Args:
            dates: List of datetime objects or strings
            demands: List of demand values
            prices: Optional list of prices (as exogenous variable)

        Returns:
            DataFrame with datetime index
        """
        df = pd.DataFrame({
            'ds': pd.to_datetime(dates),
            'y': demands
        })

        if prices is not None:
            df['price'] = prices

        df = df.sort_values('ds')
        df = df.set_index('ds')

        return df

    def fit(self, dates, demands, prices=None):
        """
        Train forecasting model.

        Args:
            dates: Historical dates
            demands: Historical demand values
            prices: Optional price history (for elasticity-adjusted forecasting)
        """
        self.history = self.prepare_data(dates, demands, prices)

        if len(self.history) < 7:
            raise ValueError("Need at least 7 data points for forecasting")

        if self.model_type == 'auto':
            # Choose based on data size
            if len(self.history) >= 30 and PROPHET_AVAILABLE:
                self.model_type = 'prophet'
            elif STATSMODELS_AVAILABLE:
                self.model_type = 'arima'
            else:
                self.model_type = 'naive'

        if self.model_type == 'prophet' and PROPHET_AVAILABLE:
            self._fit_prophet()
        elif self.model_type == 'arima' and STATSMODELS_AVAILABLE:
            self._fit_arima()
        elif self.model_type == 'exponential' and STATSMODELS_AVAILABLE:
            self._fit_exponential()
        else:
            # Fallback to naive with trend
            self._fit_naive()

        return self

    def _fit_prophet(self):
        """Fit Prophet model."""
        df = self.history.reset_index()
        df.columns = ['ds', 'y'] + list(df.columns[2:])

        self.model = Prophet(
            yearly_seasonality=True,
            weekly_seasonality=True,
            daily_seasonality=False,
            changepoint_prior_scale=0.05
        )

        # Add price as regressor if available
        if 'price' in df.columns:
            self.model.add_regressor('price')

        self.model.fit(df)

    def _fit_arima(self):
        """Fit ARIMA model with automatic order selection."""
        # Simple ARIMA(1,1,1) with seasonal component if enough data
        try:
            if len(self.history) >= 30:
                self.fitted_model = ARIMA(
                    self.history['y'],
                    order=(1, 1, 1),
                    seasonal_order=(1, 1, 1, 7)
                ).fit()
            else:
                self.fitted_model = ARIMA(
                    self.history['y'],
                    order=(1, 1, 1)
                ).fit()
        except Exception:
            # Fallback to simpler model
            self.fitted_model = ARIMA(
                self.history['y'],
                order=(1, 0, 0)
            ).fit()

    def _fit_exponential(self):
        """Fit Exponential Smoothing (Holt-Winters)."""
        try:
            self.fitted_model = ExponentialSmoothing(
                self.history['y'],
                trend='add',
                seasonal='add',
                seasonal_periods=7
            ).fit()
        except Exception:
            self.fitted_model = ExponentialSmoothing(
                self.history['y'],
                trend='add'
            ).fit()

    def _fit_naive(self):
        """Fit naive model (moving average with trend)."""
        self.model = None  # Use predict method logic

    def predict(self, days_ahead=30, future_prices=None):
        """
        Generate forecasts.

        Args:
            days_ahead: Number of days to forecast
            future_prices: Optional list of future prices for each day

        Returns:
            DataFrame with predictions and confidence intervals
        """
        if self.model_type == 'prophet' and PROPHET_AVAILABLE:
            return self._predict_prophet(days_ahead, future_prices)
        elif self.model_type == 'arima' and STATSMODELS_AVAILABLE:
            return self._predict_arima(days_ahead)
        elif self.model_type == 'exponential' and STATSMODELS_AVAILABLE:
            return self._predict_exponential(days_ahead)
        else:
            return self._predict_naive(days_ahead)

    def _predict_prophet(self, days_ahead, future_prices):
        """Generate Prophet predictions."""
        future = self.model.make_future_dataframe(periods=days_ahead)

        # Add price regressor if used during training
        if future_prices is not None and 'price' in self.history.columns:
            future['price'] = list(self.history['price']) + list(future_prices)

        forecast = self.model.predict(future)

        # Get future predictions only
        future_preds = forecast[forecast['ds'] > self.history.index[-1]]

        results = []
        for _, row in future_preds.iterrows():
            results.append({
                'date': row['ds'].strftime('%Y-%m-%d'),
                'predicted_demand': round(max(0, row['yhat']), 2),
                'lower_bound': round(max(0, row['yhat_lower']), 2),
                'upper_bound': round(max(0, row['yhat_upper']), 2)
            })

        return results

    def _predict_arima(self, days_ahead):
        """Generate ARIMA predictions."""
        forecast = self.fitted_model.get_forecast(steps=days_ahead)
        predictions = forecast.predicted_mean
        conf_int = forecast.conf_int()

        results = []
        last_date = self.history.index[-1]

        for i in range(days_ahead):
            date = last_date + timedelta(days=i+1)
            results.append({
                'date': date.strftime('%Y-%m-%d'),
                'predicted_demand': round(max(0, predictions.iloc[i]), 2),
                'lower_bound': round(max(0, conf_int.iloc[i, 0]), 2),
                'upper_bound': round(max(0, conf_int.iloc[i, 1]), 2)
            })

        return results

    def _predict_exponential(self, days_ahead):
        """Generate Exponential Smoothing predictions."""
        predictions = self.fitted_model.forecast(steps=days_ahead)

        results = []
        last_date = self.history.index[-1]

        for i in range(days_ahead):
            date = last_date + timedelta(days=i+1)
            results.append({
                'date': date.strftime('%Y-%m-%d'),
                'predicted_demand': round(max(0, predictions.iloc[i]), 2),
                'lower_bound': None,  # Not available in simple exp smoothing
                'upper_bound': None
            })

        return results

    def _predict_naive(self, days_ahead):
        """Generate naive predictions using trend and seasonality."""
        y = self.history['y'].values

        # Calculate trend
        if len(y) >= 14:
            recent_avg = np.mean(y[-7:])
            prev_avg = np.mean(y[-14:-7])
            trend = (recent_avg - prev_avg) / 7
        else:
            trend = (y[-1] - y[0]) / len(y)

        # Calculate weekly seasonality pattern
        if len(y) >= 14:
            daily_pattern = []
            for day in range(7):
                day_values = [y[i] for i in range(day, len(y), 7)]
                daily_pattern.append(np.mean(day_values) if day_values else y[-1])
            daily_pattern = np.array(daily_pattern)
            seasonal_factor = daily_pattern / np.mean(daily_pattern)
        else:
            seasonal_factor = np.ones(7)

        # Generate predictions
        results = []
        last_date = self.history.index[-1]
        last_value = y[-1]

        for i in range(days_ahead):
            date = last_date + timedelta(days=i+1)
            day_of_week = date.weekday()

            # Trend + seasonal component
            trend_component = trend * (i + 1)
            seasonal_component = seasonal_factor[day_of_week]

            predicted = (last_value + trend_component) * seasonal_component

            results.append({
                'date': date.strftime('%Y-%m-%d'),
                'predicted_demand': round(max(0, predicted), 2),
                'lower_bound': round(max(0, predicted * 0.8), 2),
                'upper_bound': round(max(0, predicted * 1.2), 2)
            })

        return results

    def get_accuracy_metrics(self):
        """Calculate model accuracy on training data."""
        if self.history is None:
            return None

        y_actual = self.history['y'].values

        # In-sample predictions
        if self.model_type == 'arima' and STATSMODELS_AVAILABLE:
            y_pred = self.fitted_model.fittedvalues
        elif self.model_type == 'exponential' and STATSMODELS_AVAILABLE:
            y_pred = self.fitted_model.fittedvalues
        else:
            return None

        # Calculate MAPE
        mape = np.mean(np.abs((y_actual - y_pred) / y_actual)) * 100
        rmse = np.sqrt(np.mean((y_actual - y_pred) ** 2))

        return {
            'mape': round(mape, 2),
            'rmse': round(rmse, 2)
        }


# Example usage
if __name__ == "__main__":
    # Generate sample data
    dates = pd.date_range(start='2024-01-01', periods=60, freq='D')
    base_demand = 100
    demands = []

    for i, date in enumerate(dates):
        # Trend + seasonality + noise
        trend = i * 0.5
        seasonal = 20 * np.sin(2 * np.pi * i / 7)  # Weekly pattern
        noise = np.random.normal(0, 10)
        demands.append(max(0, base_demand + trend + seasonal + noise))

    # Train and predict
    forecaster = DemandForecaster(model_type='naive')
    forecaster.fit(dates, demands)

    forecast = forecaster.predict(days_ahead=14)
    print("Forecast (next 7 days):")
    for day in forecast[:7]:
        print(f"  {day['date']}: {day['predicted_demand']} units")
