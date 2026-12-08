const mongoose = require('mongoose');
const Bid = require('../models/bid.model');
const Crop = require('../models/crop.model');

const VALID_BID_STATUS_UPDATES = new Set(['accepted', 'rejected']);

function redactContact(party, isAccepted) {
  if (!party || isAccepted) return party;
  return { _id: party._id, name: party.name };
}

exports.placeBid = async (req, res) => {
  try {
    const { crop_id, bid_amount } = req.body;
    const numericBid = Number(bid_amount);

    if (!mongoose.isValidObjectId(crop_id)) {
      return res.status(400).json({ message: 'Invalid crop ID' });
    }
    if (!Number.isFinite(numericBid) || numericBid <= 0) {
      return res.status(400).json({ message: 'Please provide a valid positive bid amount' });
    }

    const crop = await Crop.findById(crop_id);
    if (!crop) {
      return res.status(404).json({ message: 'Crop not found' });
    }

    if (crop.status !== 'available') {
      return res.status(400).json({ message: 'Crop is not available for bidding' });
    }

    if (crop.farmer_id.toString() === req.user.id) {
      return res.status(400).json({ message: 'You cannot place a bid on your own crop' });
    }

    const newBid = new Bid({
      crop_id,
      trader_id: req.user.id,
      bid_amount: numericBid,
    });

    const bid = await newBid.save();
    return res.status(201).json(bid);
  } catch (err) {
    console.error('Place bid error:', err.message);
    return res.status(500).json({ message: 'Server Error' });
  }
};

exports.getBidsForCrop = async (req, res) => {
  try {
    const { crop_id } = req.params;
    if (!mongoose.isValidObjectId(crop_id)) {
      return res.status(400).json({ message: 'Invalid crop ID' });
    }

    const crop = await Crop.findById(crop_id);
    if (!crop) {
      return res.status(404).json({ message: 'Crop not found' });
    }

    if (crop.farmer_id.toString() !== req.user.id && req.user.role !== 'Admin') {
      return res.status(403).json({ message: 'Not authorized to view these bids' });
    }

    const bids = await Bid.find({ crop_id })
      .populate('trader_id', ['name', 'phone'])
      .sort({ createdAt: -1 })
      .lean();

    const sanitized = bids.map((bid) => ({
      ...bid,
      trader_id: redactContact(bid.trader_id, bid.status === 'accepted'),
    }));

    return res.json(sanitized);
  } catch (err) {
    console.error('Get bids for crop error:', err.message);
    return res.status(500).json({ message: 'Server Error' });
  }
};

exports.getFarmerBids = async (req, res) => {
  try {
    const crops = await Crop.find({ farmer_id: req.user.id }).select('_id');
    const cropIds = crops.map((c) => c._id);

    const bids = await Bid.find({ crop_id: { $in: cropIds } })
      .populate('trader_id', ['name', 'phone', 'email'])
      .populate('crop_id', ['type'])
      .sort({ createdAt: -1 })
      .lean();

    // Enforce double-blind contact privacy until a bid is accepted
    const sanitized = bids.map((bid) => ({
      ...bid,
      trader_id: redactContact(bid.trader_id, bid.status === 'accepted'),
    }));

    return res.json(sanitized);
  } catch (err) {
    console.error('Get farmer bids error:', err.message);
    return res.status(500).json({ message: 'Server Error' });
  }
};

exports.getTraderBids = async (req, res) => {
  try {
    const bids = await Bid.find({ trader_id: req.user.id })
      .populate({
        path: 'crop_id',
        select: ['type', 'farmer_id', 'expected_price', 'quantity'],
        populate: {
          path: 'farmer_id',
          select: ['name', 'phone', 'email'],
        },
      })
      .sort({ createdAt: -1 })
      .lean();

    // Enforce double-blind contact privacy until a bid is accepted
    const sanitized = bids.map((bid) => {
      if (!bid.crop_id) return bid;
      return {
        ...bid,
        crop_id: {
          ...bid.crop_id,
          farmer_id: redactContact(bid.crop_id.farmer_id, bid.status === 'accepted'),
        },
      };
    });

    return res.json(sanitized);
  } catch (err) {
    console.error('Get trader bids error:', err.message);
    return res.status(500).json({ message: 'Server Error' });
  }
};

exports.updateBidStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid bid ID' });
    }
    if (!VALID_BID_STATUS_UPDATES.has(status)) {
      return res.status(400).json({ message: 'Invalid bid status' });
    }

    const bid = await Bid.findById(id);
    if (!bid) {
      return res.status(404).json({ message: 'Bid not found' });
    }

    const crop = await Crop.findById(bid.crop_id);
    if (!crop) {
      return res.status(404).json({ message: 'Associated crop not found' });
    }

    if (crop.farmer_id.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to update this bid' });
    }

    if (bid.status !== 'pending') {
      return res.status(400).json({ message: 'Bid has already been processed' });
    }

    if (status === 'accepted') {
      // Atomically transition crop from available -> sold to prevent double-accept races
      const claimedCrop = await Crop.findOneAndUpdate(
        { _id: bid.crop_id, farmer_id: req.user.id, status: 'available' },
        { $set: { status: 'sold' } },
        { new: true }
      );
      if (!claimedCrop) {
        return res.status(409).json({ message: 'Crop is already sold or unavailable' });
      }
    }

    const updatedBid = await Bid.findOneAndUpdate(
      { _id: bid._id, status: 'pending' },
      { $set: { status } },
      { new: true }
    );

    if (!updatedBid) {
      return res.status(409).json({ message: 'Bid has already been processed' });
    }

    if (status === 'accepted') {
      await Bid.updateMany(
        { crop_id: bid.crop_id, _id: { $ne: bid._id }, status: 'pending' },
        { $set: { status: 'rejected' } }
      );
    }

    return res.json(updatedBid);
  } catch (err) {
    console.error('Update bid status error:', err.message);
    return res.status(500).json({ message: 'Server Error' });
  }
};
