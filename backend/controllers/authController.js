const User = require('../models/user.model');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { isValidEmail, isValidPhone } = require('../lib/validators');

const PUBLIC_ROLES = new Set(['Farmer', 'Trader']);

function signAuthToken(user) {
  const payload = { id: user._id, role: user.role };
  return jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1d' });
}

// Register a new Farmer or Trader
exports.registerUser = async (req, res) => {
  try {
    const { name, email, password, role, location, phone } = req.body;

    const cleanName = typeof name === 'string' ? name.trim() : '';
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const cleanLocation = typeof location === 'string' ? location.trim() : '';
    const cleanPhone = typeof phone === 'string' ? phone.trim() : '';

    if (!cleanName || cleanName.length < 2) {
      return res.status(400).json({ message: 'Please provide a valid full name' });
    }
    if (!isValidEmail(cleanEmail)) {
      return res.status(400).json({ message: 'Please provide a valid email address' });
    }
    if (typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters long' });
    }
    if (!PUBLIC_ROLES.has(role)) {
      return res.status(400).json({ message: 'Role must be either Farmer or Trader' });
    }
    if (!cleanLocation) {
      return res.status(400).json({ message: 'Please provide your location' });
    }
    if (!isValidPhone(cleanPhone)) {
      return res.status(400).json({ message: 'Please provide a valid phone number' });
    }

    const existingUser = await User.findOne({ email: cleanEmail });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = new User({
      name: cleanName,
      email: cleanEmail,
      password: hashedPassword,
      role,
      location: cleanLocation,
      phone: cleanPhone,
    });

    await user.save();

    const token = signAuthToken(user);
    return res.status(201).json({
      token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    console.error('Register error:', err.message);
    return res.status(500).json({ message: 'Server Error' });
  }
};

// Authenticate user and return JWT
exports.loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

    if (!isValidEmail(cleanEmail) || typeof password !== 'string' || !password) {
      return res.status(400).json({ message: 'Please provide a valid email and password' });
    }

    const user = await User.findOne({ email: cleanEmail });
    if (!user) {
      return res.status(400).json({ message: 'Invalid Credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid Credentials' });
    }

    const token = signAuthToken(user);
    return res.json({
      token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    console.error('Login error:', err.message);
    return res.status(500).json({ message: 'Server Error' });
  }
};
