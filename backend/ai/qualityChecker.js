const { generateJsonFromGemini } = require('./geminiClient');

function analyzeQualitySimulated(imagePathOrCropType) {
  const cType = String(imagePathOrCropType).toLowerCase();

  let predictedQuality = 'Grade B (Standard)';
  if (cType.includes('bad') || cType.includes('poor') || cType.includes('low')) {
    predictedQuality = 'Grade C (Low Quality)';
  } else if (cType.includes('good') || cType.includes('premium') || cType.includes('high')) {
    predictedQuality = 'Grade A (Premium)';
  }

  const confidence = (85.0 + Math.random() * 14.9).toFixed(2);

  return {
    status: 'success',
    quality_score: predictedQuality,
    confidence: `${confidence}%`,
    message: 'Fallback AI simulation used.',
  };
}

/**
 * Grades crop quality using Gemini with heuristic fallback.
 */
async function analyzeQuality(imagePathOrCropType) {
  if (!imagePathOrCropType) {
    return { status: 'error', message: 'No image path provided.' };
  }

  const prompt = `Analyze the likely quality of an Indian crop described as '${imagePathOrCropType}'. Return ONLY a valid JSON object with the keys: 'status' (string 'success'), 'quality_score' (string, exactly one of 'Grade A (Premium)', 'Grade B (Standard)', or 'Grade C (Low Quality)'), 'confidence' (string like '95.5%'), and 'message' (string, short reasoning). No markdown formatting.`;

  const geminiResult = await generateJsonFromGemini(prompt);
  if (geminiResult && typeof geminiResult.quality_score === 'string') {
    return geminiResult;
  }

  return analyzeQualitySimulated(imagePathOrCropType);
}

module.exports = { analyzeQuality, analyzeQualitySimulated };
