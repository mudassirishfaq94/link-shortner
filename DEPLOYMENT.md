# URL Shortener - Hostinger Deployment Guide

## Prerequisites

### Hostinger Requirements
- **VPS Hosting** or **Cloud Hosting** plan (shared hosting won't work)
- Node.js support (version 14 or higher)
- SSH access to your server
- Domain or subdomain configured

### Check Your Hostinger Plan
1. Log into your Hostinger control panel
2. Verify you have Node.js support
3. Ensure you can access SSH/terminal

## Deployment Steps

### Step 1: Prepare Your Files
Upload these files to your domain's root directory using Hostinger File Manager:

**Required Files:**
```
├── server.js
├── start.js
├── package.json
├── db.js
├── .env.production
├── public/
│   ├── index.html
│   ├── app.js
│   └── styles.css
└── data/ (create empty folder)
```

**DO NOT upload:**
- `node_modules/` folder
- `.env` file (use `.env.production` instead)
- Database files (*.db, *.db-shm, *.db-wal)

### Step 2: Configure Environment
1. Edit `.env.production` file:
   ```env
   NODE_ENV=production
   PORT=3000
   BASE_URL=https://yourdomain.com
   DB_PATH=./data/url-shortener.db
   SESSION_SECRET=your-super-secure-random-string-here
   ```

2. Replace `yourdomain.com` with your actual domain/subdomain

### Step 3: Install Dependencies
Connect to your server via SSH and run:
```bash
cd /path/to/your/domain
npm install
```

### Step 4: Start the Application
```bash
npm run production
```

### Step 5: Configure Process Manager (Recommended)
To keep your app running 24/7, use PM2:

```bash
# Install PM2 globally
npm install -g pm2

# Start your app with PM2
pm2 start start.js --name "url-shortener"

# Save PM2 configuration
pm2 save

# Setup PM2 to start on server reboot
pm2 startup
```

### Step 6: Configure Reverse Proxy (if needed)
If using Apache/Nginx, configure it to proxy requests to your Node.js app running on port 3000.

## Troubleshooting

### Common Issues:

1. **"Cannot find module" errors**
   - Run `npm install` in your project directory

2. **Database permission errors**
   - Ensure the `data/` folder has write permissions
   - Run: `chmod 755 data/`

3. **Port already in use**
   - Change PORT in `.env.production`
   - Or kill existing process: `pkill -f node`

4. **App stops running**
   - Use PM2 process manager (see Step 5)
   - Check logs: `pm2 logs url-shortener`

### Checking if it's working:
1. Visit your domain in a browser
2. Try creating a short URL
3. Test the short URL redirect
4. Check click statistics

## File Permissions
Ensure proper permissions:
```bash
chmod 644 *.js *.json *.md
chmod 755 data/
chmod 644 public/*
```

## Security Notes
- Change the SESSION_SECRET in production
- Consider adding rate limiting
- Use HTTPS (SSL certificate)
- Regularly backup your database

## Support
If you encounter issues:
1. Check Hostinger's Node.js documentation
2. Contact Hostinger support for server-specific issues
3. Verify all files were uploaded correctly