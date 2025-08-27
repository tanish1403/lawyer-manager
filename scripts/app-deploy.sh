#!/bin/bash
set -e  # Exit immediately if a command fails

echo "📂 Navigating to the project directory..."
cd /home/ubuntu/cloverq-app/frontend

echo "🚨 Resetting repository to match remote..."
git fetch origin main  # Ensure we have the latest changes
git reset --hard origin/main  # Force reset local branch to remote
git clean -fd  # Remove untracked files and directories

echo "🔄 Pulling latest changes..."
git pull origin main --rebase || (echo "❌ Git pull failed!" && exit 1)

echo "📌 Running Prisma migrations..."
if [ -d "node_modules/@prisma/client" ]; then
  if ! npx prisma migrate deploy; then
    echo "❌ Prisma migration failed! Stopping deployment."
    exit 1  # Stop deployment if database migration fails
  fi
  
  echo "🔄 Generating Prisma client..."
  npx prisma generate
else
  echo "⚠️ Prisma client not installed, skipping migrations."
fi

echo "⚙️ Building the application..."
npm install --legacy-peer-deps  # Ensure dependencies are up to date
npm run build

echo "🚀 Starting the application with PM2..."
cp -r public .next/standalone/ && cp -r .next/static .next/standalone/.next/

# Stop any existing PM2 process for this application
pm2 delete cloverq-app 2>/dev/null || true

# Start the application with PM2
pm2 start .next/standalone/server.js --name "cloverq-app" --log-date-format "YYYY-MM-DD HH:mm:ss"

echo "✅ Deployment completed successfully!"