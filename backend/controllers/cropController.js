const mongoose = require('mongoose');
const Crop = require('../models/crop.model');
const User = require('../models/user.model');
const ImageKit = require('imagekit');
const { escapeRegex } = require('../lib/validators');

const VALID_CROP_STATUSES = new Set(['pending_verification', 'available', 'sold']);

const hasValidImageKitConfig =
  Boolean(process.env.IMAGEKIT_PUBLIC_KEY) &&
  process.env.IMAGEKIT_PUBLIC_KEY !== 'your_public_key' &&
  Boolean(process.env.IMAGEKIT_PRIVATE_KEY) &&
  process.env.IMAGEKIT_PRIVATE_KEY !== 'your_private_key' &&
  Boolean(process.env.IMAGEKIT_URL_ENDPOINT) &&
  process.env.IMAGEKIT_URL_ENDPOINT !== 'https://ik.imagekit.io/your_endpoint';

// Configure ImageKit
let imagekit;
if (hasValidImageKitConfig) {
  try {
    imagekit = new ImageKit({
      publicKey: process.env.IMAGEKIT_PUBLIC_KEY,
      privateKey: process.env.IMAGEKIT_PRIVATE_KEY,
      urlEndpoint: process.env.IMAGEKIT_URL_ENDPOINT,
    });
  } catch (error) {
    console.log('ImageKit config error (will fail on upload if keys are bad):', error.message);
  }
}

// Create a new crop listing
exports.createCrop = async (req, res) => {
  try {
    const { type, quantity, expected_price, quality_score } = req.body;

    const cleanType = typeof type === 'string' ? type.trim() : '';
    const numericQty = Number(quantity);
    const numericPrice = Number(expected_price);

    if (!cleanType || cleanType.length > 100) {
      return res.status(400).json({ message: 'Please provide a valid crop type' });
    }
    if (!Number.isFinite(numericQty) || numericQty <= 0) {
      return res.status(400).json({ message: 'Quantity must be a positive number' });
    }
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      return res.status(400).json({ message: 'Expected price must be a positive number' });
    }

    const photos = [];
    if (req.file && imagekit) {
      try {
        const response = await imagekit.upload({
          file: req.file.buffer,
          fileName: req.file.originalname,
          folder: '/crops',
        });
        photos.push(response.url);
      } catch (uploadErr) {
        console.error('ImageKit upload failed, creating listing without photo:', uploadErr.message);
      }
    }

    const newCrop = new Crop({
      farmer_id: req.user.id,
      type: cleanType,
      quantity: numericQty,
      expected_price: numericPrice,
      photos,
      quality_score:
        typeof quality_score === 'string' && quality_score.trim()
          ? quality_score.trim()
          : 'Pending Analysis',
      status: 'available',
    });

    const crop = await newCrop.save();
    return res.status(201).json(crop);
  } catch (err) {
    console.error('Create crop error:', err.message);
    return res.status(500).json({ message: 'Server Error' });
  }
};

// Get all available crops with optional filters for type, max_price, and search
exports.getAllCrops = async (req, res) => {
  try {
    const { type, max_price, search } = req.query;

    const query = { status: 'available' };

    if (typeof type === 'string' && type.trim()) {
      query.type = { $regex: `^${escapeRegex(type.trim())}$`, $options: 'i' };
    }

    if (max_price !== undefined && max_price !== '') {
      const parsedMax = Number(max_price);
      if (!Number.isFinite(parsedMax) || parsedMax < 0) {
        return res.status(400).json({ message: 'Invalid max_price filter' });
      }
      query.expected_price = { $lte: parsedMax };
    }

    if (typeof search === 'string' && search.trim()) {
      const safeRegex = escapeRegex(search.trim().slice(0, 80));
      const matchingFarmers = await User.find({
        location: { $regex: safeRegex, $options: 'i' },
      }).select('_id');
      const farmerIds = matchingFarmers.map((f) => f._id);

      query.$or = [
        { type: { $regex: safeRegex, $options: 'i' } },
        { quality_score: { $regex: safeRegex, $options: 'i' } },
        ...(farmerIds.length > 0 ? [{ farmer_id: { $in: farmerIds } }] : []),
      ];
    }

    const crops = await Crop.find(query)
      .populate('farmer_id', ['name', 'location'])
      .sort({ createdAt: -1 });
    return res.json(crops);
  } catch (err) {
    console.error('Get crops error:', err.message);
    return res.status(500).json({ message: 'Server Error' });
  }
};

// Get all crops belonging to the authenticated farmer
exports.getFarmerCrops = async (req, res) => {
  try {
    const crops = await Crop.find({ farmer_id: req.user.id }).sort({ createdAt: -1 });
    return res.json(crops);
  } catch (err) {
    console.error('Get farmer crops error:', err.message);
    return res.status(500).json({ message: 'Server Error' });
  }
};

// Update the status of a crop (Admin)
exports.updateCropStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid crop ID' });
    }
    if (!VALID_CROP_STATUSES.has(status)) {
      return res.status(400).json({ message: 'Invalid crop status' });
    }

    const crop = await Crop.findByIdAndUpdate(id, { $set: { status } }, { new: true });
    if (!crop) {
      return res.status(404).json({ message: 'Crop not found' });
    }

    return res.json(crop);
  } catch (err) {
    console.error('Update crop status error:', err.message);
    return res.status(500).json({ message: 'Server Error' });
  }
};
