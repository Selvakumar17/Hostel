const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_ADMIN;

const auth = (req, res, next) => {
  const token = req.cookies?.adminToken;

  if (!token) {
    return res.status(401).json({ error: 'Authorization denied, token missing' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded; 
    next();

  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token has expired' });
    }

    console.error("Token verification failed:", err.message);
    return res.status(401).json({ error: 'Invalid token' });
  }
};

module.exports = auth;
