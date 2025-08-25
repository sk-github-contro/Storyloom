#!/bin/bash

echo "🚀 Quick AI Setup - Start with Hugging Face"
echo "============================================"

# Create .env file if it doesn't exist
if [ ! -f "server/.env" ]; then
    echo "📝 Creating .env file..."
    touch server/.env
fi

echo ""
echo "🎯 STEP 1: Get Hugging Face Token"
echo "=================================="
echo "1. Go to: https://huggingface.co/"
echo "2. Sign up for FREE account"
echo "3. Go to Settings → Access Tokens"
echo "4. Click 'New token'"
echo "5. Name: storyloom-hf-vision"
echo "6. Role: Read"
echo "7. Copy the token"
echo ""

echo "🎯 STEP 2: Add Token to .env"
echo "============================="
echo "Add this line to server/.env:"
echo "HUGGING_FACE_API_KEY=your_token_here"
echo ""

echo "🎯 STEP 3: Restart Server"
echo "========================="
echo "cd server && npm run dev"
echo ""

echo "🎯 STEP 4: Test Upload"
echo "======================"
echo "1. Go to: http://localhost:3005"
echo "2. Upload an image"
echo "3. Check console for AI analysis"
echo ""

echo "💡 Why Hugging Face?"
echo "==================="
echo "✅ Completely FREE (no limits)"
echo "✅ Most advanced AI model"
echo "✅ No credit card required"
echo "✅ Best image recognition"
echo "✅ Easy to set up"
echo ""

echo "🎉 That's it! Start with just this one service."
echo "You can add more later if needed." 