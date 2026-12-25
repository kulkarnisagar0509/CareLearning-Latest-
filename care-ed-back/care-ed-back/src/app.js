


import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';

// Import routes
import authRoutes from './routes/authRoutes.js';
import pageRoutes from './routes/pageRoutes.js';
import mediaRoutes from './routes/mediaRoutes.js';
import contactRoutes from './routes/contactRoutes.js';
import applicationRoutes from './routes/applicationRoutes.js';
import settingsRoutes from './routes/settingsRoutes.js';
import eventRoutes from './routes/eventRoutes.js';

// Import middleware
import { errorHandler, notFound } from './middlewares/errorHandler.js';

dotenv.config();

const app = express();

// Trust proxy - required for rate limiting behind cloud hosting (Render, Heroku, etc.)
app.set('trust proxy', 1);

// Disable ETag generation for API responses.
// Express auto-generates weak ETags, which lets clients (especially iOS Safari)
// answer 304 Not Modified and serve a stale cached body even after content changed.
app.set('etag', false);


// ================= SECURITY ================= //

// iOS Safari fix: disable crossOriginEmbedderPolicy and relax
// crossOriginOpenerPolicy.  Helmet v7 defaults set
//   Cross-Origin-Embedder-Policy: credentialless
//   Cross-Origin-Opener-Policy:  same-origin
// COEP:credentialless causes iOS Safari to BLOCK cross-origin API responses
// because the requesting document (on carelearning.ca) is not in the same
// COEP context as the API (on backend.carelearning.ca).  All other browsers
// are more permissive, which is why the bug only appears on iOS.
app.use(helmet({
  crossOriginEmbedderPolicy: false,        // ← prevent iOS Safari blocking
  crossOriginOpenerPolicy: { policy: "same-origin-allow-popups" }, // ← allow popups
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));


// ================= CORS FIX ================= //

// ✅ Add all allowed origins
const allowedOrigins = [
  "https://carelearning.ca",
  "https://www.carelearning.ca",
  "https://care-ed-front.vercel.app"
];

// ✅ Dynamic CORS (IMPORTANT)
const corsOptions = {
  origin: function (origin, callback) {
    // Allow requests without origin (Postman, mobile apps)
    if (!origin) return callback(null, true);

    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else if (origin && (origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:'))) {
      // Allow any localhost port during development
      callback(null, true);
    } else if (origin && (origin.startsWith('http://192.168.') || origin.startsWith('http://10.') || origin.startsWith('http://172.'))) {
      // Allow any LAN IP origin during development (mobile/other devices on same network)
      callback(null, true);
    } else {
      callback(new Error(`❌ CORS blocked for: ${origin}`));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  // iOS Safari sends these headers in preflight; ALL must be listed or
  // Safari rejects the request before it even reaches the server.
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'Cache-Control',
    'Pragma',
    'Expires',
    'Accept',
    'X-Requested-With',
    'Origin'
  ],
  // iOS Safari cannot read response headers unless they are explicitly
  // exposed via Access-Control-Expose-Headers.  Without this, the browser
  // hides Authorization and custom headers from the JS fetch/axios layer.
  exposedHeaders: [
    'Content-Length',
    'Content-Type',
    'Authorization',
    'X-Total-Count'
  ],
  // Cache preflight responses for 24 hours.  Without this, iOS Safari sends
  // an OPTIONS request for every single API call, and on slow mobile
  // connections those extra round-trips can time out or fail.
  maxAge: 86400
};

app.use(cors(corsOptions));


// ✅ Handle preflight requests (VERY IMPORTANT)
// Must use the SAME corsOptions so iOS Safari sees the allowedHeaders
// in the OPTIONS response — a bare cors() uses defaults and omits them.
app.options('*', cors(corsOptions));


// ================= RATE LIMIT ================= //

const publicLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    // Use real IP from proxy headers or fallback to socket IP
    return req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.ip || req.socket.remoteAddress;
  },
  message: {
    success: false,
    error: 'Too many requests, please try again later.'
  }
});

// ================= BODY PARSER ================= //

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));


// ================= NO-CACHE FOR API ================= //
// iOS Safari aggressively caches GET/fetch responses (and serves stale 304s)
// when no explicit Cache-Control is set. This means content edited via the
// admin panel (e.g. new programs) would not appear on iPhones/iPads until the
// cache expired, while Windows/Android/Mac revalidated and showed updates.
// Force every API response to never be cached by browsers, CDNs, or proxies.
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0');
  res.set('Pragma', 'no-cache');
  res.set('Expires', '0');
  res.set('Surrogate-Control', 'no-store');
  next();
});


// ================= ROUTES ================= //

// Auth routes have their own rate limiters defined in authRoutes.js
app.use('/api/auth', authRoutes);
app.use('/api/pages', publicLimiter, pageRoutes);
app.use('/api/media', publicLimiter, mediaRoutes);
app.use('/api/contact', publicLimiter, contactRoutes);
app.use('/api/applications', publicLimiter, applicationRoutes);
app.use('/api/settings', publicLimiter, settingsRoutes);
app.use('/api/events', publicLimiter, eventRoutes);



// ================= HEALTH ================= //

app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'Care-Ed API is running 🚀',
    timestamp: new Date().toISOString()
  });
});


// ================= ERROR HANDLING ================= //

app.use(notFound);

app.use((err, req, res, next) => {
  console.error("❌ Error:", err.message);

  // Handle CORS errors clearly
  // iOS Safari requires CORS headers on EVERY response, including errors.
  // Without these headers, Safari treats the 403 as a CORS failure and
  // caches the rejection — blocking ALL subsequent requests from that origin.
  if (err.message.includes("CORS")) {
    const origin = req.headers.origin;
    if (origin && allowedOrigins.includes(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Credentials', 'true');
    }
    return res.status(403).json({
      success: false,
      error: err.message
    });
  }

  next(err);
});

app.use(errorHandler);


export default app;