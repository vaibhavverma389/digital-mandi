const { analyzeQuality } = require('../ai/qualityChecker');
const { predictPrice } = require('../ai/pricePredictor');

// Controller for AI functionalities
exports.qualityCheck = async (req, res) => {
  try {
    const { image_path } = req.body;

    if (!image_path) {
      return res.status(400).json({ message: 'Please provide an image_path' });
    }

    const result = await analyzeQuality(image_path);
    if (result.status === 'error') {
      return res.status(400).json({ message: result.message });
    }

    res.json(result);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ message: 'AI Quality Check Failed' });
  }
};

// Controller for price prediction functionality
exports.predictPrice = async (req, res) => {
  try {
    const { crop_type, quantity } = req.body;

    if (!crop_type || quantity === undefined || quantity === null || quantity === '') {
      return res.status(400).json({ message: 'Please provide crop_type and quantity' });
    }

    const result = await predictPrice(crop_type, quantity);
    if (result.status === 'error') {
      return res.status(400).json({ message: result.message });
    }

    res.json(result);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ message: 'AI Price Prediction Failed' });
  }
};
