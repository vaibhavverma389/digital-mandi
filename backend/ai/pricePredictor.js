const { generateJsonFromGemini } = require('./geminiClient');

const HISTORICAL_DATA = {
  wheat: { base: 2200, volatility: 200 },
  rice: { base: 3000, volatility: 300 },
  corn: { base: 1800, volatility: 150 },
  sugarcane: { base: 350, volatility: 50 },
  cotton: { base: 6000, volatility: 500 },
};

function predictPriceSimulated(cropType, quantity) {
  const cType = String(cropType).toLowerCase();

  let basePrice = 2000.0;
  for (const [key, data] of Object.entries(HISTORICAL_DATA)) {
    if (cType.includes(key)) {
      basePrice = data.base;
      break;
    }
  }

  if (cType.includes('bad') || cType.includes('poor') || cType.includes('low')) {
    basePrice *= 0.5;
  } else if (cType.includes('good') || cType.includes('premium') || cType.includes('high')) {
    basePrice *= 1.5;
  }

  const bulkDiscount = quantity > 50 ? 0.98 : 1.0;
  const suggestedPrice = Math.round(basePrice * bulkDiscount * 100) / 100;

  return {
    status: 'success',
    suggested_price_per_unit: suggestedPrice,
    currency: 'INR',
    message: 'Fallback AI simulation used.',
  };
}

/**
 * Predicts expected price per quintal in INR using Gemini with heuristic fallback.
 */
async function predictPrice(cropType, quantity) {
  const numericQty = Number(quantity);
  if (!cropType || !Number.isFinite(numericQty) || numericQty <= 0) {
    return { status: 'error', message: 'Invalid crop_type or quantity provided.' };
  }

  const prompt = `As an agricultural pricing expert in India, predict the expected price per quintal in INR for ${numericQty} quintals of '${cropType}'. Return ONLY a valid JSON object with these exact keys: 'status' (string 'success'), 'suggested_price_per_unit' (number, the price per quintal), 'currency' (string 'INR'), and 'message' (string, explanation). No markdown formatting.`;

  const geminiResult = await generateJsonFromGemini(prompt);
  if (
    geminiResult &&
    typeof geminiResult.suggested_price_per_unit === 'number' &&
    Number.isFinite(geminiResult.suggested_price_per_unit)
  ) {
    return geminiResult;
  }

  return predictPriceSimulated(cropType, numericQty);
}

module.exports = { predictPrice, predictPriceSimulated };
