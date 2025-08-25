#!/bin/bash

echo "🚀 Setting up MemoryAI - AI-Powered Video Storytelling Platform"
echo "================================================================"

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js v16 or higher."
    exit 1
fi

echo "✅ Node.js version: $(node --version)"

# Install frontend dependencies
echo "📦 Installing frontend dependencies..."
npm install

# Install backend dependencies
echo "📦 Installing backend dependencies..."
cd server
npm install
cd ..

# Create .env file for server if it doesn't exist
if [ ! -f "server/.env" ]; then
    echo "📝 Creating server environment file..."
    cp server/env.example server/.env
    echo "✅ Environment file created. You can modify server/.env as needed."
fi

echo ""
echo "🎉 Setup complete!"
echo ""
echo "To start the application:"
echo "  Frontend only: npm start"
echo "  Backend only: npm run server"
echo "  Both together: npm run dev:full"
echo ""
echo "The application will be available at:"
echo "  Frontend: http://localhost:3000"
echo "  Backend:  http://localhost:5000"
echo ""
echo "Happy storytelling! 🎬✨" 