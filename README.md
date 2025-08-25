# MemoryAI - AI-Powered Video Storytelling Platform

MemoryAI is a modern React TypeScript application that transforms your video and image memories into compelling stories using AI technology. Built with a beautiful purple/blue gradient design and comprehensive features for media management and story creation.

## 🚀 Features

### Core Features
- **Drag & Drop Upload**: Seamless file upload with progress tracking
- **AI Transcription**: Automatic speech recognition using Whisper/AssemblyAI
- **AI Vision Tagging**: Intelligent content tagging with Google Vision API
- **Smart Search**: Advanced search through transcripts and tags
- **AI Story Generation**: Create compelling narratives from user prompts
- **Video Clip Selection**: Precise clip selection and story assembly
- **Modern UI**: Responsive design with Tailwind CSS and glass morphism effects

### Technical Stack
- **Frontend**: React 18 with TypeScript
- **Styling**: Tailwind CSS with custom gradient themes
- **Icons**: Lucide React for modern iconography
- **State Management**: Context API for global state
- **Backend**: Express.js with file upload handling
- **API Integrations**: Ready for Whisper, AssemblyAI, and Google Vision APIs

## 📁 Project Structure

```
MemoryAI/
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

## 🛠️ Installation & Setup

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn

### Frontend Setup
1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm start
```

The frontend will run on `http://localhost:3000`

### Backend Setup
1. Navigate to the server directory:
```bash
cd server
```

2. Install server dependencies:
```bash
npm install
```

3. Create environment file:
```bash
cp env.example .env
```

4. Start the server:
```bash
npm run dev
```

The backend will run on `http://localhost:5000`

## 🎨 Design Features

### Modern UI Elements
- **Glass Morphism**: Translucent cards with backdrop blur
- **Gradient Themes**: Purple/blue gradient color scheme
- **Smooth Animations**: Framer Motion for fluid transitions
- **Responsive Design**: Mobile-first approach
- **Dark Theme**: Eye-friendly dark interface

### Interactive Components
- **Drag & Drop**: Intuitive file upload interface
- **Progress Tracking**: Real-time upload and processing status
- **Smart Search**: Filter by type, tags, and content
- **Story Builder**: Visual clip selection and arrangement

## 🔧 API Integrations

### Ready for Production
The application is structured to easily integrate with:

- **OpenAI Whisper**: For speech-to-text transcription
- **AssemblyAI**: Alternative transcription service
- **Google Vision API**: For image content analysis and tagging
- **Cloud Storage**: For scalable file storage

### Current Implementation
- Simulated AI processing for demonstration
- Real file upload and storage
- RESTful API endpoints
- Error handling and validation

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

## 🔮 Future Enhancements

- **Real AI Integration**: Connect to actual AI services
- **Video Editing**: In-browser video editing capabilities
- **Collaboration**: Multi-user story creation
- **Export Options**: Multiple output formats
- **Analytics**: Usage tracking and insights
- **Mobile App**: React Native companion app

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

**MemoryAI** - Transform your memories into compelling stories with AI-powered video storytelling. 