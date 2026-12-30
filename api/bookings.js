/* Vercel entry point. The handler lives in netlify/functions/bookings.js. */
module.exports = require('./_netlify-shim')(require('../netlify/functions/bookings').handler);
