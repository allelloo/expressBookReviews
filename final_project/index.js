const express = require('express');
const jwt = require('jsonwebtoken');
const session = require('express-session');
const customer_routes = require('./router/auth_users.js').authenticated;
const genl_routes = require('./router/general.js').general;
require('dotenv').config();

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/customer', session({
  secret: process.env.SESSION_SECRET || 'fingerprint_customer',
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax' },
}));

app.use('/customer/auth/*', (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : req.session.jwt_token;
  if (!token) return res.status(401).json({ status: 'fail', message: 'Authentication token required' });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'fingerprint_customer');
    req.session.username = payload.username;
    req.session.jwt_token = token;
    return next();
  } catch (error) {
    return res.status(401).json({ status: 'fail', message: 'Invalid or expired authentication token' });
  }
});

const PORT = Number(process.env.PORT) || 5000;
app.use('/customer', customer_routes);
app.use('/', genl_routes);
app.listen(PORT, () => console.log(`Server is running on port ${PORT}`));
