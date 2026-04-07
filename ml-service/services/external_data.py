"""
External Data Services for Real-Time Pricing Intelligence
Integrates with free APIs: FRED (economic data), Exchange Rates
"""
import os
import json
from datetime import datetime, timedelta
from typing import Optional, Dict, Any
import asyncio
import aiohttp

# Cache for API responses
_cache = {
    'fred': {},
    'exchange_rates': {},
    'competitor_prices': {}
}

CACHE_TTL = {
    'fred': 3600,  # 1 hour
    'exchange_rates': 300,  # 5 minutes
    'competitor_prices': 1800  # 30 minutes
}


class FREDService:
    """Federal Reserve Economic Data API Service"""

    BASE_URL = "https://api.stlouisfed.org/fred"

    # Popular economic indicators
    SERIES = {
        'CPIAUCSL': 'Consumer Price Index (Inflation)',
        'CPILFESL': 'Core CPI (excl. food & energy)',
        'UNRATE': 'Unemployment Rate',
        'FEDFUNDS': 'Federal Funds Rate',
        'GDP': 'Gross Domestic Product',
        'PCEC1': 'Personal Consumption Expenditures',
        'DGS10': '10-Year Treasury Rate',
        'T5YIE': '5-Year Breakeven Inflation Rate',
        'UMCSENT': 'Consumer Sentiment',
        'RSAFS': 'Retail Sales'
    }

    def __init__(self, api_key: Optional[str] = None):
        self.api_key = api_key or os.getenv('FRED_API_KEY')

    async def get_series_data(self, series_id: str, limit: int = 12) -> Dict:
        """
        Fetch economic data series from FRED.

        Args:
            series_id: FRED series identifier
            limit: Number of recent observations

        Returns:
            Dict with series metadata and observations
        """
        cache_key = f"{series_id}_{limit}"

        # Check cache
        cached = _cache['fred'].get(cache_key)
        if cached and (datetime.now() - cached['timestamp']).seconds < CACHE_TTL['fred']:
            return cached['data']

        if not self.api_key:
            # Return mock data if no API key
            return self._get_mock_data(series_id)

        url = f"{self.BASE_URL}/series/observations"
        params = {
            'series_id': series_id,
            'api_key': self.api_key,
            'file_type': 'json',
            'sort_order': 'desc',
            'limit': limit
        }

        try:
            async with aiohttp.ClientSession() as session:
                async with session.get(url, params=params, timeout=30) as response:
                    if response.status == 200:
                        data = await response.json()

                        # Process observations
                        observations = []
                        for obs in data.get('observations', []):
                            try:
                                value = float(obs['value'])
                                observations.append({
                                    'date': obs['date'],
                                    'value': value
                                })
                            except (ValueError, TypeError):
                                continue

                        result = {
                            'series_id': series_id,
                            'series_name': self.SERIES.get(series_id, series_id),
                            'last_updated': datetime.now().isoformat(),
                            'observations': observations,
                            'latest_value': observations[0]['value'] if observations else None,
                            'latest_date': observations[0]['date'] if observations else None
                        }

                        # Cache result
                        _cache['fred'][cache_key] = {
                            'data': result,
                            'timestamp': datetime.now()
                        }

                        return result
                    else:
                        return self._get_mock_data(series_id)

        except Exception as e:
            print(f"FRED API Error: {e}")
            return self._get_mock_data(series_id)

    def _get_mock_data(self, series_id: str) -> Dict:
        """Return realistic mock economic data."""
        mock_values = {
            'CPIAUCSL': 310.0,  # CPI ~310 in 2024
            'CPILFESL': 295.0,
            'UNRATE': 3.8,
            'FEDFUNDS': 5.33,
            'GDP': 28000.0,  # Billions
            'DGS10': 4.5,
            'UMCSENT': 95.0
        }

        # Generate mock historical data
        base_value = mock_values.get(series_id, 100.0)
        observations = []

        for i in range(12, 0, -1):
            date = datetime.now() - timedelta(days=i*30)
            # Add some random variation
            variation = (12 - i) * 0.2 if series_id.startswith('CP') else 0
            noise = (i % 3) * 0.1
            value = base_value + variation + noise

            observations.append({
                'date': date.strftime('%Y-%m-%d'),
                'value': round(value, 2)
            })

        return {
            'series_id': series_id,
            'series_name': self.SERIES.get(series_id, series_id),
            'last_updated': datetime.now().isoformat(),
            'observations': observations,
            'latest_value': observations[-1]['value'] if observations else base_value,
            'latest_date': observations[-1]['date'] if observations else datetime.now().strftime('%Y-%m-%d'),
            'note': 'MOCK DATA - Set FRED_API_KEY for real data'
        }

    async def get_inflation_rate(self) -> float:
        """Get YoY inflation rate from CPI."""
        data = await self.get_series_data('CPIAUCSL', limit=13)
        observations = data.get('observations', [])

        if len(observations) >= 2:
            current = observations[0]['value']
            year_ago = observations[-1]['value']
            yoy_inflation = ((current - year_ago) / year_ago) * 100
            return round(yoy_inflation, 2)

        return 3.2  # Default/mock

    async def get_economic_summary(self) -> Dict:
        """Get summary of key economic indicators."""
        key_series = ['CPIAUCSL', 'UNRATE', 'FEDFUNDS', 'DGS10']
        results = {}

        for series in key_series:
            data = await self.get_series_data(series, limit=1)
            results[series] = {
                'name': self.SERIES.get(series, series),
                'value': data.get('latest_value'),
                'date': data.get('latest_date')
            }

        # Calculate inflation rate
        inflation = await self.get_inflation_rate()

        return {
            'inflation_rate_yoy': inflation,
            'indicators': results,
            'timestamp': datetime.now().isoformat()
        }


class ExchangeRateService:
    """Free Currency Exchange Rate Service"""

    PRIMARY_URL = "https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies"
    FALLBACK_URL = "https://latest.currency-api.pages.dev/v1/currencies"

    def __init__(self):
        self.base_currency = 'usd'

    async def get_rates(self, base: str = 'usd') -> Dict:
        """
        Get all exchange rates for base currency.

        Args:
            base: Base currency code (default: USD)

        Returns:
            Dict with exchange rates
        """
        cache_key = f"rates_{base}"

        # Check cache
        cached = _cache['exchange_rates'].get(cache_key)
        if cached and (datetime.now() - cached['timestamp']).seconds < CACHE_TTL['exchange_rates']:
            return cached['data']

        # Try primary API
        url = f"{self.PRIMARY_URL}/{base.lower()}.json"

        try:
            async with aiohttp.ClientSession() as session:
                async with session.get(url, timeout=10) as response:
                    if response.status == 200:
                        data = await response.json()

                        result = {
                            'base': base.upper(),
                            'date': data.get('date'),
                            'rates': data.get(base.lower(), {})
                        }

                        # Cache result
                        _cache['exchange_rates'][cache_key] = {
                            'data': result,
                            'timestamp': datetime.now()
                        }

                        return result

        except Exception as e:
            print(f"Exchange rate primary API error: {e}")

        # Try fallback
        try:
            url = f"{self.FALLBACK_URL}/{base.lower()}.json"
            async with aiohttp.ClientSession() as session:
                async with session.get(url, timeout=10) as response:
                    if response.status == 200:
                        data = await response.json()
                        return {
                            'base': base.upper(),
                            'date': data.get('date'),
                            'rates': data.get(base.lower(), {})
                        }
        except Exception as e:
            print(f"Exchange rate fallback API error: {e}")

        # Return mock data if both fail
        return self._get_mock_rates(base)

    def _get_mock_rates(self, base: str) -> Dict:
        """Return realistic mock exchange rates."""
        mock_rates = {
            'eur': 0.92,
            'gbp': 0.79,
            'jpy': 150.5,
            'cad': 1.35,
            'aud': 1.52,
            'chf': 0.88,
            'cny': 7.19,
            'inr': 83.0,
            'brl': 4.95,
            'mxn': 17.05
        }

        return {
            'base': base.upper(),
            'date': datetime.now().strftime('%Y-%m-%d'),
            'rates': mock_rates,
            'note': 'MOCK DATA - API unavailable'
        }

    async def convert(self, amount: float, from_currency: str, to_currency: str) -> Dict:
        """
        Convert amount between currencies.

        Args:
            amount: Amount to convert
            from_currency: Source currency code
            to_currency: Target currency code

        Returns:
            Dict with conversion details
        """
        from_currency = from_currency.lower()
        to_currency = to_currency.lower()

        if from_currency == to_currency:
            return {
                'amount': amount,
                'from': from_currency.upper(),
                'to': to_currency.upper(),
                'converted_amount': amount,
                'rate': 1.0
            }

        rates_data = await self.get_rates(from_currency)
        rates = rates_data.get('rates', {})

        rate = rates.get(to_currency)
        if rate is None:
            # Try via USD as intermediate
            usd_rates = await self.get_rates('usd')
            if from_currency == 'usd':
                rate = usd_rates['rates'].get(to_currency)
            elif to_currency == 'usd':
                rate = 1.0 / usd_rates['rates'].get(from_currency, 1)
            else:
                # Cross rate
                from_usd = 1.0 / usd_rates['rates'].get(from_currency, 1)
                to_usd = usd_rates['rates'].get(to_currency, 1)
                rate = from_usd * to_usd

        converted = amount * rate if rate else amount

        return {
            'amount': amount,
            'from': from_currency.upper(),
            'to': to_currency.upper(),
            'converted_amount': round(converted, 2),
            'rate': round(rate, 6) if rate else None,
            'date': rates_data.get('date')
        }


class CompetitorPriceService:
    """
    Competitor Price Tracking Service.
    Note: In production, use PricesAPI or similar service.
    For demo, we'll simulate competitor data.
    """

    async def get_competitor_prices(self, product_sku: str, product_name: str) -> Dict:
        """
        Fetch competitor prices for a product.

        Args:
            product_sku: Product SKU
            product_name: Product name

        Returns:
            Dict with competitor pricing data
        """
        cache_key = f"{product_sku}"

        # Check cache
        cached = _cache['competitor_prices'].get(cache_key)
        if cached and (datetime.now() - cached['timestamp']).seconds < CACHE_TTL['competitor_prices']:
            return cached['data']

        # Simulate competitor data based on product
        # In production, this would call PricesAPI, ShoppingScraper, etc.
        competitors = self._generate_mock_competitors(product_sku, product_name)

        result = {
            'product_sku': product_sku,
            'product_name': product_name,
            'last_updated': datetime.now().isoformat(),
            'competitors': competitors,
            'market_position': self._calculate_market_position(competitors),
            'price_index': self._calculate_price_index(competitors)
        }

        # Cache result
        _cache['competitor_prices'][cache_key] = {
            'data': result,
            'timestamp': datetime.now()
        }

        return result

    def _generate_mock_competitors(self, sku: str, name: str) -> list:
        """Generate realistic competitor data."""
        # Extract base price from SKU or generate
        import hashlib
        hash_val = int(hashlib.md5(sku.encode()).hexdigest(), 16)
        base_price = 50 + (hash_val % 950)  # $50-$1000 range

        competitors = [
            {
                'retailer': 'Amazon',
                'price': round(base_price * 0.95, 2),
                'shipping': 0,
                'availability': 'In Stock',
                'url': f'https://amazon.com/dp/{sku}'
            },
            {
                'retailer': 'Walmart',
                'price': round(base_price * 0.97, 2),
                'shipping': 5.99,
                'availability': 'In Stock',
                'url': f'https://walmart.com/ip/{sku}'
            },
            {
                'retailer': 'Best Buy',
                'price': round(base_price * 1.02, 2),
                'shipping': 0,
                'availability': 'In Stock',
                'url': f'https://bestbuy.com/site/{sku}'
            },
            {
                'retailer': 'Target',
                'price': round(base_price * 0.99, 2),
                'shipping': 5.99,
                'availability': 'Limited Stock',
                'url': f'https://target.com/p/{sku}'
            }
        ]

        # Add some randomness
        for comp in competitors:
            variation = (hash_val % 10) / 100
            comp['price'] = round(comp['price'] * (1 + variation), 2)

        return competitors

    def _calculate_market_position(self, competitors: list) -> str:
        """Determine if our price is competitive."""
        prices = [c['price'] for c in competitors]
        avg_price = sum(prices) / len(prices)

        # Assume our price is in the middle
        our_price = avg_price

        if our_price <= min(prices) * 1.02:
            return 'price_leader'
        elif our_price >= max(prices) * 0.98:
            return 'premium'
        else:
            return 'competitive'

    def _calculate_price_index(self, competitors: list) -> float:
        """Calculate price index (our price / market average)."""
        prices = [c['price'] for c in competitors]
        avg_price = sum(prices) / len(prices)

        # Assume our price matches average for mock
        return round(100.0, 1)  # 100 = average market price


# Singleton instances
fred_service = FREDService()
exchange_service = ExchangeRateService()
competitor_service = CompetitorPriceService()


async def get_pricing_context(product_sku: str = None) -> Dict:
    """
    Get complete pricing context including economic indicators,
    exchange rates, and competitor data.
    """
    tasks = [
        fred_service.get_economic_summary(),
        exchange_service.get_rates('usd'),
    ]

    if product_sku:
        tasks.append(competitor_service.get_competitor_prices(product_sku, ""))

    results = await asyncio.gather(*tasks, return_exceptions=True)

    context = {
        'economic': results[0] if not isinstance(results[0], Exception) else {},
        'exchange_rates': results[1] if not isinstance(results[1], Exception) else {},
        'timestamp': datetime.now().isoformat()
    }

    if product_sku and len(results) > 2:
        context['competitors'] = results[2] if not isinstance(results[2], Exception) else {}

    return context


if __name__ == "__main__":
    # Test the services
    async def test():
        # Test FRED
        fred = FREDService()
        econ_summary = await fred.get_economic_summary()
        print("Economic Summary:", json.dumps(econ_summary, indent=2))

        # Test Exchange Rates
        exchange = ExchangeRateService()
        rates = await exchange.get_rates('usd')
        print("\nExchange Rates (sample):", {
            'eur': rates['rates'].get('eur'),
            'gbp': rates['rates'].get('gbp')
        })

        # Test conversion
        conversion = await exchange.convert(100, 'usd', 'eur')
        print(f"\n$100 USD = €{conversion['converted_amount']} EUR")

        # Test Competitor
        comp = CompetitorPriceService()
        comp_data = await comp.get_competitor_prices('TV-001', 'Smart TV')
        print(f"\nCompetitor prices for TV-001: {len(comp_data['competitors'])} competitors")

    asyncio.run(test())
