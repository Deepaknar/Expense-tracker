import axios from 'axios';

const fallbackRates = {
  USD: {
    INR: 83.21,
    EUR: 0.92,
    GBP: 0.79
  },
  INR: {
    USD: 0.012,
    EUR: 0.011,
    GBP: 0.0095
  }
};

export async function getExchangeRates(base = 'USD', symbols = 'INR,EUR,GBP') {
  const symbolList = symbols
    .split(',')
    .map((symbol) => symbol.trim())
    .filter(Boolean);

  try {
    const response = await axios.get('https://api.frankfurter.app/latest', {
      params: {
        from: base,
        to: symbolList.join(',')
      },
      timeout: 3500
    });

    return {
      base: response.data.base,
      date: response.data.date,
      provider: 'Frankfurter',
      rates: response.data.rates
    };
  } catch (_error) {
    const rates = Object.fromEntries(symbolList.map((symbol) => [symbol, fallbackRates[base]?.[symbol] || 1]));

    return {
      base,
      date: new Date().toISOString().slice(0, 10),
      provider: 'Fallback demo rates',
      rates
    };
  }
}
