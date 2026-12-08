const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const multer = require('multer');
const cropController = require('../controllers/cropController');

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_IMAGE_MIME_TYPES.has(file.mimetype)) {
      const err = new Error('Only JPG, PNG, WEBP, and GIF images are allowed');
      err.statusCode = 400;
      return cb(err);
    }
    return cb(null, true);
  },
});

// Farmer crop creation route with validated image upload
router.post('/', protect, authorize('Farmer'), upload.single('image'), cropController.createCrop);

// Public marketplace route to browse available crops
router.get('/', cropController.getAllCrops);

// Farmer route to fetch own crop listings
router.get('/farmer', protect, authorize('Farmer'), cropController.getFarmerCrops);

// Admin route to update crop availability status
router.put('/:id/status', protect, authorize('Admin'), cropController.updateCropStatus);

module.exports = router;
