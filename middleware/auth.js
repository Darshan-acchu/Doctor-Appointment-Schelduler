const jwt = require('jsonwebtoken');
require('dotenv').config();

const authMiddleware = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ success: false, message: 'Access denied. No token provided.' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(403).json({ success: false, message: 'Invalid or expired token.' });
  }
};

const clinicAuth = (req, res, next) => {
  authMiddleware(req, res, () => {
    if (req.user.role !== 'clinic') {
      return res.status(403).json({ success: false, message: 'Access denied. Clinic only.' });
    }
    next();
  });
};

const patientAuth = (req, res, next) => {
  authMiddleware(req, res, () => {
    if (req.user.role !== 'patient') {
      return res.status(403).json({ success: false, message: 'Access denied. Patient only.' });
    }
    next();
  });
};

module.exports = { authMiddleware, clinicAuth, patientAuth };
