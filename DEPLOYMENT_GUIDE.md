# Deployment Guide

This guide covers deploying the Reddit Clone backend to various platforms.

---

## 🐳 Docker Deployment

### Local Development with Docker

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f api

# Stop services
docker-compose down

# Reset database
docker-compose down -v
docker-compose up -d
```

Access:
- API: http://localhost:5000
- pgAdmin: http://localhost:5050 (admin@admin.com / admin)

---

## ☁️ Cloud Platforms

### 1. Railway.app

**Steps:**

1. **Create account** at [railway.app](https://railway.app)

2. **Install Railway CLI**
   ```bash
   npm install -g @railway/cli
   railway login
   ```

3. **Initialize project**
   ```bash
   railway init
   ```

4. **Add PostgreSQL**
   - In Railway dashboard → New → Database → PostgreSQL

5. **Set environment variables**
   ```bash
   railway variables set JWT_SECRET=your-secret-key
   railway variables set SESSION_SECRET=your-session-key
   railway variables set FRONTEND_URL=https://your-frontend.com
   ```

6. **Deploy**
   ```bash
   railway up
   ```

Railway will automatically:
- Build your app
- Run migrations
- Connect to PostgreSQL
- Assign a public URL

---

### 2. Heroku

**Prerequisites:**
- Heroku account
- Heroku CLI installed

**Steps:**

1. **Create Heroku app**
   ```bash
   heroku create reddit-clone-api
   ```

2. **Add PostgreSQL**
   ```bash
   heroku addons:create heroku-postgresql:mini
   ```

3. **Set environment variables**
   ```bash
   heroku config:set JWT_SECRET=your-secret-key
   heroku config:set SESSION_SECRET=your-session-key
   heroku config:set FRONTEND_URL=https://your-frontend.com
   heroku config:set NODE_ENV=production
   ```

4. **Add Procfile**
   Create `Procfile` in root:
   ```
   web: npm run build && npm run prisma:migrate deploy && npm start
   release: npm run prisma:migrate deploy
   ```

5. **Deploy**
   ```bash
   git push heroku main
   ```

6. **View logs**
   ```bash
   heroku logs --tail
   ```

---

### 3. Render.com

**Steps:**

1. **Create account** at [render.com](https://render.com)

2. **Create PostgreSQL database**
   - Dashboard → New → PostgreSQL
   - Copy internal database URL

3. **Create Web Service**
   - Dashboard → New → Web Service
   - Connect GitHub repository
   - Set configuration:
     - **Build Command:** `npm install && npm run build && npm run prisma:generate`
     - **Start Command:** `npm run prisma:migrate deploy && npm start`

4. **Set environment variables**
   ```
   DATABASE_URL=<postgres-internal-url>
   JWT_SECRET=your-secret-key
   SESSION_SECRET=your-session-key
   FRONTEND_URL=https://your-frontend.com
   NODE_ENV=production
   PORT=5000
   ```

5. **Deploy**
   - Render auto-deploys on git push

---

### 4. DigitalOcean App Platform

**Steps:**

1. **Create account** at [digitalocean.com](https://digitalocean.com)

2. **Create app**
   - Apps → Create App
   - Connect GitHub repository

3. **Add database**
   - Add Resource → Database → PostgreSQL

4. **Configure app**
   - Build Command: `npm install && npm run build && npm run prisma:generate`
   - Run Command: `npm run prisma:migrate deploy && npm start`

5. **Environment variables**
   ```
   DATABASE_URL=${db.DATABASE_URL}
   JWT_SECRET=your-secret-key
   SESSION_SECRET=your-session-key
   FRONTEND_URL=https://your-frontend.com
   ```

---

### 5. AWS (EC2 + RDS)

**More Complex Setup:**

1. **Create RDS PostgreSQL instance**
   - Navigate to RDS → Create database
   - Choose PostgreSQL
   - Note connection details

2. **Create EC2 instance**
   - Launch Ubuntu server
   - Configure security groups (allow ports 22, 5000)

3. **SSH into EC2**
   ```bash
   ssh -i your-key.pem ubuntu@your-ec2-ip
   ```

4. **Install dependencies**
   ```bash
   # Install Node.js
   curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
   sudo apt-get install -y nodejs
   
   # Install PM2
   sudo npm install -g pm2
   
   # Install Git
   sudo apt-get install git
   ```

5. **Clone repository**
   ```bash
   git clone your-repo-url
   cd reddit-clone-express
   ```

6. **Install packages**
   ```bash
   npm install
   ```

7. **Create .env file**
   ```bash
   nano .env
   ```
   Paste your environment variables

8. **Build and migrate**
   ```bash
   npm run build
   npm run prisma:generate
   npm run prisma:migrate deploy
   ```

9. **Start with PM2**
   ```bash
   pm2 start npm --name "reddit-api" -- start
   pm2 save
   pm2 startup
   ```

10. **Setup Nginx reverse proxy** (Optional)
    ```bash
    sudo apt install nginx
    sudo nano /etc/nginx/sites-available/reddit-api
    ```
    
    Add configuration:
    ```nginx
    server {
        listen 80;
        server_name your-domain.com;

        location / {
            proxy_pass http://localhost:5000;
            proxy_http_version 1.1;
            proxy_set_header Upgrade $http_upgrade;
            proxy_set_header Connection 'upgrade';
            proxy_set_header Host $host;
            proxy_cache_bypass $http_upgrade;
        }
    }
    ```
    
    Enable site:
    ```bash
    sudo ln -s /etc/nginx/sites-available/reddit-api /etc/nginx/sites-enabled/
    sudo nginx -t
    sudo systemctl restart nginx
    ```

---

### 6. VPS (Ubuntu Server)

Similar to AWS EC2 steps above. Works with:
- DigitalOcean Droplets
- Linode
- Vultr
- Hetzner

**Quick Setup Script:**

```bash
#!/bin/bash

# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js 18
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install PostgreSQL
sudo apt install postgresql postgresql-contrib -y
sudo systemctl start postgresql

# Create database
sudo -u postgres psql -c "CREATE DATABASE reddit_clone;"
sudo -u postgres psql -c "CREATE USER reddit_user WITH PASSWORD 'your-password';"
sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE reddit_clone TO reddit_user;"

# Install PM2
sudo npm install -g pm2

# Clone and setup app
git clone your-repo-url /var/www/reddit-api
cd /var/www/reddit-api
npm install

# Create .env
cat > .env << EOF
DATABASE_URL=postgresql://reddit_user:your-password@localhost:5432/reddit_clone?schema=public
JWT_SECRET=$(openssl rand -base64 32)
SESSION_SECRET=$(openssl rand -base64 32)
PORT=5000
NODE_ENV=production
FRONTEND_URL=https://your-frontend.com
EOF

# Build and migrate
npm run build
npm run prisma:generate
npm run prisma:migrate deploy

# Start with PM2
pm2 start npm --name "reddit-api" -- start
pm2 save
pm2 startup

echo "✅ Deployment complete!"
echo "API running at http://your-server-ip:5000"
```

---

## 🔒 SSL/HTTPS Setup

### Using Certbot (Let's Encrypt)

```bash
# Install Certbot
sudo apt install certbot python3-certbot-nginx

# Get certificate
sudo certbot --nginx -d your-domain.com

# Auto-renewal
sudo certbot renew --dry-run
```

---

## 📊 Monitoring & Logging

### PM2 Monitoring

```bash
# View logs
pm2 logs reddit-api

# Monitor resources
pm2 monit

# Status
pm2 status
```

### Setup Error Tracking (Sentry)

```bash
npm install @sentry/node
```

Update `server.ts`:
```typescript
import * as Sentry from "@sentry/node";

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV
});

// Add before error handler
app.use(Sentry.Handlers.errorHandler());
```

---

## 🔄 CI/CD with GitHub Actions

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to Production

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
      
      - name: Install dependencies
        run: npm ci
      
      - name: Build
        run: npm run build
      
      - name: Deploy to Railway
        run: |
          npm install -g @railway/cli
          railway up
        env:
          RAILWAY_TOKEN: ${{ secrets.RAILWAY_TOKEN }}
```

---

## 📝 Post-Deployment Checklist

- [ ] Database migrations ran successfully
- [ ] Environment variables set correctly
- [ ] API responds at /api/health
- [ ] CORS allows frontend domain
- [ ] SSL certificate installed
- [ ] Monitoring/logging configured
- [ ] Backups scheduled
- [ ] Domain DNS configured
- [ ] Rate limiting enabled (if needed)
- [ ] Error tracking configured

---

## 🆘 Troubleshooting

**Database connection fails:**
```bash
# Check DATABASE_URL format
# Verify database is running
# Check firewall rules
```

**Build fails:**
```bash
# Clear node_modules and reinstall
rm -rf node_modules package-lock.json
npm install
```

**Migrations fail:**
```bash
# Reset and rerun migrations
npm run prisma:migrate reset
npm run prisma:migrate deploy
```

**Port already in use:**
```bash
# Find process using port
lsof -i :5000
# Kill process
kill -9 <PID>
```
