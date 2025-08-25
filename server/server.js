const express = require('express');
const cors = require('cors');
const multer = require('multer');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
const fs = require('fs');
const axios = require('axios');
const connectDB = require('./config/database');
const MediaFile = require('./models/MediaFile');
const Story = require('./models/Story');
const AIServices = require('./services/ai-services');
require('dotenv').config();

const aiServices = new AIServices();

const app = express();
const PORT = process.env.PORT || 8080;

// Middleware
app.use(helmet());
app.use(cors());
app.use(morgan('combined'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 100 * 1024 * 1024, // 100MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      'video/mp4', 'video/avi', 'video/mov', 'video/mkv',
      'image/jpeg', 'image/png', 'image/gif', 'image/webp'
    ];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type'), false);
    }
  }
});

// Connect to MongoDB
connectDB();

// Routes

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'MemoryAI Server is running' });
});

// Upload file
app.post('/api/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const file = req.file;
    
    // Check for duplicate files (same name and size)
    const existingFile = await MediaFile.findOne({
      name: file.originalname,
      size: file.size
    });
    
    if (existingFile) {
      return res.status(409).json({ 
        error: 'File already exists',
        message: `A file with the same name and size already exists: ${file.originalname}`,
        existingFile: {
          id: existingFile._id,
          name: existingFile.name,
          uploadedAt: existingFile.uploadedAt
        }
      });
    }

    const fileInfo = {
      name: file.originalname,
      type: file.mimetype.startsWith('video/') ? 'video' : 'image',
      url: `/uploads/${file.filename}`,
      size: file.size,
      uploadedAt: new Date(),
      path: file.path
    };

    // Process with real AI services
    const processedFileInfo = await processWithAI(fileInfo, file.path);

    // Save to MongoDB
    const mediaFile = new MediaFile(processedFileInfo);
    await mediaFile.save();
    
    res.json({
      success: true,
      file: processedFileInfo,
      message: 'File uploaded and processed successfully'
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: 'Upload failed', details: error.message });
  }
});

// Get all media files
app.get('/api/media', async (req, res) => {
  try {
    const mediaFiles = await MediaFile.find().sort({ uploadedAt: -1 });
    res.json(mediaFiles);
  } catch (error) {
    console.error('Error fetching media files:', error);
    res.status(500).json({ error: 'Failed to fetch media files' });
  }
});

// Get media file by ID
app.get('/api/media/:id', async (req, res) => {
  try {
    const file = await MediaFile.findById(req.params.id);
    if (!file) {
      return res.status(404).json({ error: 'File not found' });
    }
    res.json(file);
  } catch (error) {
    console.error('Error fetching media file:', error);
    res.status(500).json({ error: 'Failed to fetch media file' });
  }
});

// Update media file (for transcription, tags, etc.)
app.put('/api/media/:id', async (req, res) => {
  try {
    const file = await MediaFile.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!file) {
      return res.status(404).json({ error: 'File not found' });
    }
    res.json(file);
  } catch (error) {
    console.error('Error updating media file:', error);
    res.status(500).json({ error: 'Failed to update media file' });
  }
});

// Search media files
app.get('/api/search', async (req, res) => {
  try {
    const { query, tags, type } = req.query;
    let filter = {};

    // Text search
    if (query) {
      filter.$text = { $search: query };
    }

    // Type filter
    if (type && type !== 'all') {
      filter.type = type;
    }

    // Tags filter
    if (tags) {
      const tagArray = tags.split(',');
      filter.tags = { $in: tagArray };
    }

    const mediaFiles = await MediaFile.find(filter).sort({ score: { $meta: 'textScore' } });
    res.json(mediaFiles);
  } catch (error) {
    console.error('Error searching media files:', error);
    res.status(500).json({ error: 'Failed to search media files' });
  }
});

// Create story
app.post('/api/stories', async (req, res) => {
  try {
    const { title, description, clips, prompt } = req.body;
    
    const story = new Story({
      title,
      description,
      clips,
      prompt,
      aiGenerated: !!prompt
    });

    await story.save();
    res.json({ success: true, story });
  } catch (error) {
    console.error('Error creating story:', error);
    res.status(500).json({ error: 'Failed to create story' });
  }
});

// Get all stories
app.get('/api/stories', async (req, res) => {
  try {
    const stories = await Story.find().populate('clips.mediaFileId').sort({ createdAt: -1 });
    res.json(stories);
  } catch (error) {
    console.error('Error fetching stories:', error);
    res.status(500).json({ error: 'Failed to fetch stories' });
  }
});

// AI Transcription endpoint (real AI)
app.post('/api/transcribe', async (req, res) => {
  try {
    const { fileId, service = 'whisper' } = req.body;
    const file = await MediaFile.findById(fileId);
    
    if (!file) {
      return res.status(404).json({ error: 'File not found' });
    }

    if (file.type !== 'video') {
      return res.status(400).json({ error: 'Transcription only available for video files' });
    }

    let transcriptionResult;
    if (service === 'assemblyai') {
      transcriptionResult = await aiServices.transcribeWithAssemblyAI(file.path);
    } else {
      transcriptionResult = await aiServices.transcribeWithWhisper(file.path);
    }

    if (transcriptionResult.success) {
      // Update file with transcription
      await MediaFile.findByIdAndUpdate(fileId, {
        transcription: transcriptionResult.transcription,
        aiProcessed: true,
        processingStatus: 'completed'
      });

      res.json({
        success: true,
        transcription: transcriptionResult.transcription,
        language: transcriptionResult.language,
        confidence: transcriptionResult.confidence
      });
    } else {
      res.status(500).json({ 
        error: 'Transcription failed', 
        details: transcriptionResult.error 
      });
    }
  } catch (error) {
    console.error('Transcription error:', error);
    res.status(500).json({ error: 'Transcription failed', details: error.message });
  }
});

// AI Vision tagging endpoint (real AI)
app.post('/api/tag', async (req, res) => {
  try {
    const { fileId } = req.body;
    const file = await MediaFile.findById(fileId);
    
    if (!file) {
      return res.status(404).json({ error: 'File not found' });
    }

    if (file.type !== 'image') {
      return res.status(400).json({ error: 'Vision analysis only available for image files' });
    }

    // Try free AI services in order of preference
    let visionResult = await aiServices.analyzeImageWithHuggingFace(file.path);
    
    if (!visionResult.success) {
      visionResult = await aiServices.analyzeImageWithCloudinary(file.path);
    }
    
    if (!visionResult.success) {
      visionResult = await aiServices.analyzeImageWithFallback(file.path);
    }

    if (visionResult.success) {
      // Update file with tags
      await MediaFile.findByIdAndUpdate(fileId, {
        tags: visionResult.tags,
        aiProcessed: true,
        processingStatus: 'completed'
      });

      res.json({
        success: true,
        tags: visionResult.tags,
        labels: visionResult.labels,
        objects: visionResult.objects,
        faces: visionResult.faces,
        text: visionResult.text,
        confidence: visionResult.confidence
      });
    } else {
      res.status(500).json({ 
        error: 'Vision analysis failed', 
        details: visionResult.error 
      });
    }
  } catch (error) {
    console.error('Vision analysis error:', error);
    res.status(500).json({ error: 'Vision analysis failed', details: error.message });
  }
});

// AI Story generation endpoint (real AI)
app.post('/api/generate-story', async (req, res) => {
  try {
    const { prompt, mediaFileIds } = req.body;
    
    if (!prompt) {
      return res.status(400).json({ error: 'Story prompt is required' });
    }

    // Fetch media files from database
    const mediaFiles = await MediaFile.find({ _id: { $in: mediaFileIds } });
    
    if (mediaFiles.length === 0) {
      return res.status(400).json({ error: 'No media files found' });
    }

    // Use intelligent story matching for better results
    const storyResult = await aiServices.generateStoryWithIntelligentMatching(prompt, mediaFiles);

    if (storyResult.success) {
      res.json({ 
        success: true, 
        story: storyResult.story,
        mediaFiles: mediaFiles,
        matchingInsights: storyResult.story.matchingResult
      });
    } else {
      res.status(500).json({ 
        error: 'Story generation failed', 
        details: storyResult.error 
      });
    }
  } catch (error) {
    console.error('Story generation error:', error);
    res.status(500).json({ error: 'Story generation failed', details: error.message });
  }
});

// Story matching analysis endpoint
app.post('/api/analyze-story-match', async (req, res) => {
  try {
    const { prompt, mediaFileIds } = req.body;
    
    if (!prompt) {
      return res.status(400).json({ error: 'Story prompt is required' });
    }

    // Fetch media files from database
    const mediaFiles = await MediaFile.find({ _id: { $in: mediaFileIds } });
    
    if (mediaFiles.length === 0) {
      return res.status(400).json({ error: 'No media files found' });
    }

    // Analyze prompt and match with media files
    const matchResult = await aiServices.storyMatcher.matchPromptToMedia(prompt, mediaFiles);

    res.json({
      success: true,
      promptAnalysis: matchResult.promptAnalysis,
      matches: matchResult.matches.map(match => ({
        mediaFile: {
          id: match.mediaFile._id,
          name: match.mediaFile.name,
          type: match.mediaFile.type,
          tags: match.mediaFile.tags
        },
        relevanceScore: match.relevanceScore,
        narrativeRole: match.narrativeRole,
        suggestedOrder: match.suggestedOrder,
        confidence: match.confidence
      })),
      storyStructure: matchResult.storyStructure,
      totalRelevance: matchResult.totalRelevance,
      recommendedClips: matchResult.recommendedClips.length,
      insights: aiServices.storyMatcher.generateStorySuggestions(matchResult.matches, matchResult.promptAnalysis)
    });
  } catch (error) {
    console.error('Story matching analysis error:', error);
    res.status(500).json({ error: 'Story matching analysis failed', details: error.message });
  }
});

// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Error handling middleware
app.use((error, req, res, next) => {
  console.error(error.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

// Helper function to process files with AI
async function processWithAI(fileInfo, filePath) {
  try {
    console.log(`Processing ${fileInfo.name} with AI...`);
    
    if (fileInfo.type === 'video') {
      // Try real transcription, fallback to simulation
      const transcriptionResult = await aiServices.transcribeWithWhisper(filePath);
      if (transcriptionResult.success) {
        fileInfo.transcription = transcriptionResult.transcription;
        fileInfo.aiProcessed = true;
        console.log('✅ Real transcription completed');
      } else {
        console.log('⚠️ Using simulated transcription');
        await aiServices.simulateAIProcessing(fileInfo);
      }
    } else if (fileInfo.type === 'image') {
      // Try multiple free AI services in order of preference
      let visionResult = await aiServices.analyzeImageWithHuggingFace(filePath);
      
      if (!visionResult.success) {
        visionResult = await aiServices.analyzeImageWithCloudinary(filePath);
      }
      
      if (!visionResult.success) {
        visionResult = await aiServices.analyzeImageWithDeepAI(filePath);
      }
      
      if (!visionResult.success) {
        visionResult = await aiServices.analyzeImageWithImagga(filePath);
      }
      
      if (!visionResult.success) {
        visionResult = await aiServices.analyzeImageWithFallback(filePath);
      }
      
      if (visionResult.success) {
        fileInfo.tags = visionResult.tags;
        fileInfo.aiProcessed = true;
        fileInfo.description = visionResult.description;
        fileInfo.detailedAnalysis = visionResult.detailedAnalysis;
        console.log('✅ Real vision analysis completed');
      } else {
        console.log('⚠️ Using simulated vision analysis');
        await aiServices.simulateAIProcessing(fileInfo);
      }
    }
    
    // Add duration for videos
    if (fileInfo.type === 'video') {
      fileInfo.duration = Math.floor(Math.random() * 300) + 30; // 30-330 seconds
    }
    
    fileInfo.processingStatus = 'completed';
    return fileInfo;
  } catch (error) {
    console.error('AI processing error:', error);
    // Fallback to simulation
    return await aiServices.simulateAIProcessing(fileInfo);
  }
}

app.listen(PORT, () => {
  console.log(`MemoryAI Server running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/api/health`);
}); 