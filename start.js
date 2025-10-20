#!/usr/bin/env node

/**
 * Production startup script for URL Shortener
 * This script ensures the database directory exists and starts the server
 */

const fs = require('fs');
const path = require('path');

// Ensure data directory exists
const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
  console.log('Created data directory');
}

// Load production environment if available
if (fs.existsSync('.env.production')) {
  require('dotenv').config({ path: '.env.production' });
  console.log('Loaded production environment');
} else if (fs.existsSync('.env')) {
  require('dotenv').config();
  console.log('Loaded development environment');
}

// Start the server
console.log('Starting URL Shortener server...');
require('./server.js');