const express = require('express');
const path = require('path');
const { customAlphabet } = require('nanoid');
const {
  createLink,
  getLinkByCode,
  incrementClick,
  getStats,
} = require('./db');
const cors = require('cors');

require('dotenv').config();
const app = express();
const PORT = process.env.PORT || 3000;

// Trust proxy to read original host when behind proxies
app.set('trust proxy', true);

// Configurable base URL for short links
const BASE_URL = process.env.BASE_URL || `http://localhost:${PORT}`;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Utilities
const codeAlphabet = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const genCode = customAlphabet(codeAlphabet, 7);

function isValidUrl(url) {
  try {
    const u = new URL(url);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch (_) {
    return false;
  }
}

function normalizeUrl(url) {
  // If user omitted protocol, assume https
  if (!/^https?:\/\//i.test(url)) {
    return `https://${url}`;
  }
  return url;
}

function isValidCustomCode(code) {
  // Allow alphanumeric, hyphen, underscore; length 3..32
  return /^[A-Za-z0-9_-]{3,32}$/.test(code);
}

// Enable CORS for cross-origin frontend (e.g., Vercel)
app.use(cors({ origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : '*' }));

// API: create short link
app.post('/api/shorten', async (req, res) => {
  try {
    let { longUrl, customCode } = req.body || {};

    if (!longUrl || typeof longUrl !== 'string') {
      return res.status(400).json({ error: 'Missing longUrl' });
    }

    longUrl = normalizeUrl(longUrl.trim());
    if (!isValidUrl(longUrl)) {
      return res.status(400).json({ error: 'Invalid URL' });
    }

    let code;
    if (customCode) {
      customCode = String(customCode).trim();
      if (!isValidCustomCode(customCode)) {
        return res.status(400).json({ error: 'Invalid custom code (3-32 chars, letters/numbers/-/_ only)' });
      }
      // Check uniqueness
      const existing = await getLinkByCode(customCode);
      if (existing) {
        return res.status(409).json({ error: 'Custom code already taken' });
      }
      code = customCode;
    } else {
      // Generate unique code
      do {
        code = genCode();
      } while (await getLinkByCode(code));
    }

    await createLink(code, longUrl);

    const shortUrl = `${(BASE_URL || (req.protocol + '://' + req.get('host')) )}/${code}`;
    return res.json({ code, shortUrl, longUrl });
  } catch (err) {
    console.error('Shorten error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

// Redirect by code and count click
app.get('/:code', async (req, res) => {
  try {
    const { code } = req.params;
    const record = await getLinkByCode(code);
    if (!record) {
      return res.status(404).send('Short link not found');
    }
    await incrementClick(code);
    return res.redirect(record.long_url);
  } catch (err) {
    console.error('Redirect error:', err);
    return res.status(500).send('Server error');
  }
});

// Stats for a code
app.get('/api/stats/:code', async (req, res) => {
  try {
    const { code } = req.params;
    const stats = await getStats(code);
    if (!stats) {
      return res.status(404).json({ error: 'Not found' });
    }
    return res.json(stats);
  } catch (err) {
    console.error('Stats error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

// Fallback to index.html for root
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`URL Shortener server running on http://localhost:${PORT}`);
});