# 📝 Storyloom - AI-Powered Video Storytelling Platform

**Storyloom** (also branded as MemoryAI) is a cutting-edge AI-powered video storytelling platform that transforms your video and image memories into compelling narratives. This full-stack application combines modern React frontend technology with a robust Node.js backend to deliver an intuitive, beautiful, and intelligent media processing experience.

## ✨ Key Features

### 🤖 AI-Powered Processing
- **Smart Transcription**: Automatic speech-to-text using OpenAI Whisper and AssemblyAI
- **Intelligent Image Analysis**: Advanced content tagging with multiple AI services (Google Vision, Hugging Face, BLIP)
- **Story Generation**: AI-driven narrative creation from user prompts and media content
- **Intelligent Media Matching**: Advanced algorithms to match media content with story themes

### 🎨 Modern User Experience
- **Glass Morphism Design**: Beautiful translucent interface with backdrop blur effects
- **Purple/Blue Gradient Theme**: Eye-catching color scheme with smooth transitions
- **Drag & Drop Upload**: Intuitive file upload with real-time progress tracking
- **Responsive Design**: Mobile-first approach with Tailwind CSS
- **Interactive Components**: Smooth animations powered by Framer Motion

### 🔍 Smart Search & Discovery
- **Advanced Search**: Filter by media type, tags, and transcribed content
- **Tag-Based Organization**: Intelligent content categorization
- **Story Matching Analysis**: Find the best media clips for your narratives

## 🏗️ Technical Architecture

### Frontend Stack
- **React 18** with TypeScript for type-safe development
- **Tailwind CSS** for modern, responsive styling
- **Lucide React** for beautiful iconography
- **React Dropzone** for file upload functionality
- **Axios** for API communication
- **Context API** for state management

### Backend Stack
- **Express.js** server with comprehensive middleware
- **Multer** for file upload handling
- **MongoDB** with Mongoose for data persistence
- **Multiple AI Service Integrations**:
  - OpenAI Whisper for transcription
  - AssemblyAI for alternative transcription
  - Hugging Face for free image analysis
  - Google Vision API for advanced image processing
  - BLIP for natural language image descriptions

### AI Services & Features
- **Story Matcher**: Intelligent algorithm for matching prompts to media content
- **Natural Language Processing**: Advanced text analysis for story generation
- **Fallback Systems**: Graceful degradation when AI services are unavailable
- **Free AI Alternatives**: Support for cost-effective AI processing options

## 📁 Project Structure

```
Storyloom/
├── src/
│   ├── components/          # React components
│   │   ├── Navigation.tsx
│   │   ├── UploadSection.tsx
│   │   ├── SearchSection.tsx
│   │   └── CreateStorySection.tsx
│   ├── context/            # State management
│   │   └── AppContext.tsx
│   ├── services/           # API services
│   │   └── api.ts
│   ├── types/              # TypeScript definitions
│   │   └── index.ts
│   ├── App.tsx            # Main application
│   ├── index.tsx          # Entry point
│   └── index.css          # Global styles
├── server/                 # Backend Express server
│   ├── server.js          # Main server file
│   ├── package.json       # Server dependencies
│   └── env.example        # Environment variables
├── public/                # Static assets
├── package.json           # Frontend dependencies
├── tailwind.config.js     # Tailwind configuration
└── tsconfig.json          # TypeScript configuration
```

## 🚀 Setup & Installation

### Quick Setup
```bash
# Clone the repository
git clone <your-repository-url>
cd Storyloom

# Install all dependencies
npm run setup

# Start development servers
npm run dev:full
```

### Manual Setup
1. **Install dependencies**:
```bash
npm install
cd server && npm install && cd ..
```

2. **Environment Configuration**:
```bash
cd server
cp env.example .env
# Configure AI service API keys (optional - works with fallbacks)
```

3. **Start development servers**:
```bash
# Frontend (http://localhost:3000)
npm start

# Backend (http://localhost:8080)
cd server && npm run dev
```

### Environment Configuration
- Copy `server/env.example` to `server/.env`
- Configure AI service API keys (optional - works with fallbacks)
- Supports both free and premium AI service tiers

## 🎯 Use Cases

- **Personal Memory Curation**: Transform family videos into story narratives
- **Content Creation**: Generate compelling stories from raw footage
- **Educational Projects**: Create engaging presentations from media collections
- **Business Storytelling**: Develop corporate narratives from company content
- **Social Media**: Generate stories optimized for different platforms

## 📱 Usage

### Upload Media
1. Navigate to the Upload tab
2. Drag and drop video/image files
3. Monitor upload progress and AI processing
4. View processed files with transcriptions and tags

### Search Content
1. Use the Search tab to find media
2. Filter by type (video/image)
3. Search through transcriptions and tags
4. View detailed file information

### Create Stories
1. Go to the Create Story tab
2. Enter a story prompt
3. Generate AI-powered story structure
4. Select video clips for your story
5. Save and manage your stories

## 🚀 Deployment

### Frontend Deployment
```bash
npm run build
```
Deploy the `build` folder to your hosting service.

### Backend Deployment
1. Set up environment variables
2. Install production dependencies
3. Use PM2 or similar for process management
4. Configure reverse proxy (nginx)

## 🔮 Future Roadmap

- **Real-time Collaboration**: Multi-user story creation
- **Advanced Video Editing**: In-browser clip editing and assembly
- **Export Options**: Multiple output formats (MP4, social media optimized)
- **Mobile Application**: React Native companion app
- **Enterprise Features**: Team collaboration and brand management

## 🛠️ Development Features

- **TypeScript Support**: Full type safety across the stack
- **Error Handling**: Comprehensive error management and user feedback
- **Logging**: Detailed server-side logging for debugging
- **Security**: Helmet.js for security headers and CORS configuration
- **File Management**: Organized upload system with automatic cleanup

## 📄 License

This project is open source and available under the MIT License.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## 📞 Support

For questions or support, please open an issue on GitHub.

---

**Storyloom** represents the future of digital storytelling, where artificial intelligence meets human creativity to transform raw memories into meaningful narratives. Whether you're a content creator, educator, or someone who wants to preserve memories in a compelling way, Storyloom provides the tools to bring your stories to life. 