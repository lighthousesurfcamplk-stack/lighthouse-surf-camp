/* Vercel entry point. The handler lives in netlify/functions/booking-request.js. */
module.exports = require('./_netlify-shim')(require('../netlify/functions/booking-request').handler);
