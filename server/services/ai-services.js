const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');
const StoryMatcher = require('./storyMatcher');

class AIServices {
  constructor() {
    this.openaiApiKey = process.env.OPENAI_API_KEY;
    this.googleVisionApiKey = process.env.GOOGLE_VISION_API_KEY;
    this.assemblyAiApiKey = process.env.ASSEMBLY_AI_API_KEY;
    this.huggingFaceApiKey = process.env.HUGGING_FACE_API_KEY;
    this.cloudinaryApiKey = process.env.CLOUDINARY_API_KEY;
    this.cloudinaryApiSecret = process.env.CLOUDINARY_API_SECRET;
    this.deepaiApiKey = process.env.DEEPAI_API_KEY;
    this.imaggaApiKey = process.env.IMAGGA_API_KEY;
    this.imaggaApiSecret = process.env.IMAGGA_API_SECRET;
    
    // Initialize StoryMatcher for intelligent story-media matching
    this.storyMatcher = new StoryMatcher();
  }

  // OpenAI Whisper for transcription
  async transcribeWithWhisper(audioFilePath) {
    try {
      if (!this.openaiApiKey) {
        throw new Error('OpenAI API key not configured');
      }

      const formData = new FormData();
      formData.append('file', fs.createReadStream(audioFilePath));
      formData.append('model', 'whisper-1');

      const response = await axios.post('https://api.openai.com/v1/audio/transcriptions', formData, {
        headers: {
          'Authorization': `Bearer ${this.openaiApiKey}`,
          ...formData.getHeaders()
        }
      });

      return {
        success: true,
        transcription: response.data.text,
        language: response.data.language
      };
    } catch (error) {
      console.error('Whisper transcription error:', error.message);
      return {
        success: false,
        error: error.message,
        transcription: null
      };
    }
  }

  // AssemblyAI for alternative transcription
  async transcribeWithAssemblyAI(audioFilePath) {
    try {
      if (!this.assemblyAiApiKey) {
        throw new Error('AssemblyAI API key not configured');
      }

      // Upload file to AssemblyAI
      const uploadResponse = await axios.post('https://api.assemblyai.com/v2/upload', 
        fs.createReadStream(audioFilePath), {
        headers: {
          'Authorization': this.assemblyAiApiKey,
          'Content-Type': 'application/octet-stream'
        }
      });

      const uploadUrl = uploadResponse.data.upload_url;

      // Start transcription
      const transcriptResponse = await axios.post('https://api.assemblyai.com/v2/transcript', {
        audio_url: uploadUrl,
        speaker_labels: true,
        auto_highlights: true
      }, {
        headers: {
          'Authorization': this.assemblyAiApiKey,
          'Content-Type': 'application/json'
        }
      });

      const transcriptId = transcriptResponse.data.id;

      // Poll for completion
      let transcript = null;
      for (let i = 0; i < 30; i++) {
        const statusResponse = await axios.get(`https://api.assemblyai.com/v2/transcript/${transcriptId}`, {
          headers: {
            'Authorization': this.assemblyAiApiKey
          }
        });

        if (statusResponse.data.status === 'completed') {
          transcript = statusResponse.data;
          break;
        } else if (statusResponse.data.status === 'error') {
          throw new Error('Transcription failed');
        }

        await new Promise(resolve => setTimeout(resolve, 1000));
      }

      if (!transcript) {
        throw new Error('Transcription timeout');
      }

      return {
        success: true,
        transcription: transcript.text,
        language: transcript.language_code,
        confidence: transcript.confidence,
        speakers: transcript.utterances
      };
    } catch (error) {
      console.error('AssemblyAI transcription error:', error.message);
      return {
        success: false,
        error: error.message,
        transcription: null
      };
    }
  }

  // Hugging Face Inference API for image analysis (FREE)
  async analyzeImageWithHuggingFace(imageFilePath) {
    try {
      if (!this.huggingFaceApiKey) {
        throw new Error('Hugging Face API key not configured');
      }

      console.log('🤖 Using natural description system...');
      
      // Try BLIP first for natural descriptions
      const blipResult = await this.analyzeImageWithBLIP(imageFilePath);
      
      if (blipResult.success) {
        console.log('✅ BLIP analysis successful');
        
        // Extract tags from the natural description
        const tags = this.extractTagsFromDescription(blipResult.description);
        
        return {
          success: true,
          description: blipResult.description,
          tags: tags,
          labels: tags,
          objects: tags,
          faces: false,
          text: '',
          confidence: blipResult.confidence,
          source: 'BLIP'
        };
      }
      
      // Use natural description as primary fallback
      console.log('🌿 Using natural description fallback...');
      
      const imageBuffer = fs.readFileSync(imageFilePath);
      const base64Image = imageBuffer.toString('base64');

      // Using Microsoft's ResNet-50 for detailed image classification
      const response = await axios.post(
        'https://api-inference.huggingface.co/models/microsoft/resnet-50',
        {
          inputs: `data:image/jpeg;base64,${base64Image}`
        },
        {
          headers: {
            'Authorization': `Bearer ${this.huggingFaceApiKey}`,
            'Content-Type': 'application/json'
          }
        }
      );

      const predictions = response.data;
      const labels = predictions.map(pred => pred.label).slice(0, 10);
      
      // Generate natural description instead of technical one
      const description = this.generateNaturalDescription(labels, predictions);
      const tags = this.extractTagsFromDescription(description);
      
      return {
        success: true,
        description: description,
        tags: tags,
        labels: labels,
        objects: labels,
        faces: false,
        text: '',
        confidence: predictions[0]?.score || 0.8,
        source: 'Natural'
      };
    } catch (error) {
      console.error('Hugging Face analysis error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Cloudinary AI for image analysis (FREE tier)
  async analyzeImageWithCloudinary(imageFilePath) {
    try {
      const cloudinaryApiKey = process.env.CLOUDINARY_API_KEY;
      const cloudinaryApiSecret = process.env.CLOUDINARY_API_SECRET;
      
      if (!cloudinaryApiKey || !cloudinaryApiSecret) {
        throw new Error('Cloudinary API credentials not configured');
      }

      const imageBuffer = fs.readFileSync(imageFilePath);
      const base64Image = imageBuffer.toString('base64');

      // Upload to Cloudinary with AI analysis
      const uploadResponse = await axios.post(
        'https://api.cloudinary.com/v1_1/demo/image/upload',
        {
          file: `data:image/jpeg;base64,${base64Image}`,
          upload_preset: 'ml_default',
          categorization: 'google_tagging',
          auto_tagging: 0.6
        }
      );

      const tags = uploadResponse.data.tags || [];
      const labels = tags;
      const objects = tags.filter(tag => !tag.includes('color') && !tag.includes('style'));

      return {
        success: true,
        tags: tags,
        labels: labels,
        objects: objects,
        faces: tags.some(tag => tag.includes('person') || tag.includes('face')),
        text: '',
        confidence: 0.8
      };
    } catch (error) {
      console.error('Cloudinary analysis error:', error.message);
      return {
        success: false,
        error: error.message,
        tags: []
      };
    }
  }

  // DeepAI for image analysis (FREE - 5,000 calls/month)
  async analyzeImageWithDeepAI(imageFilePath) {
    try {
      if (!this.deepaiApiKey) {
        throw new Error('DeepAI API key not configured');
      }

      const imageBuffer = fs.readFileSync(imageFilePath);
      const base64Image = imageBuffer.toString('base64');

      const response = await axios.post('https://api.deepai.org/api/general-image-recognition', {
        image: base64Image
      }, {
        headers: {
          'api-key': this.deepaiApiKey,
          'Content-Type': 'application/x-www-form-urlencoded'
        }
      });

      const predictions = response.data.output.nsfw_score || [];
      const tags = predictions.map(pred => pred.name).slice(0, 10);

      return {
        success: true,
        tags: tags,
        labels: tags,
        objects: tags,
        faces: tags.some(tag => tag.includes('person') || tag.includes('face')),
        text: '',
        confidence: 0.8
      };
    } catch (error) {
      console.error('DeepAI analysis error:', error.message);
      return {
        success: false,
        error: error.message,
        tags: []
      };
    }
  }

  // Imagga for image analysis (FREE - 1,000 calls/month)
  async analyzeImageWithImagga(imageFilePath) {
    try {
      if (!this.imaggaApiKey || !this.imaggaApiSecret) {
        throw new Error('Imagga API credentials not configured');
      }

      const imageBuffer = fs.readFileSync(imageFilePath);
      const base64Image = imageBuffer.toString('base64');

      const response = await axios.post('https://api.imagga.com/v2/tags', {
        image_base64: base64Image
      }, {
        headers: {
          'Authorization': `Basic ${Buffer.from(`${this.imaggaApiKey}:${this.imaggaApiSecret}`).toString('base64')}`,
          'Content-Type': 'application/json'
        }
      });

      const tags = response.data.result.tags.map(tag => tag.tag.en).slice(0, 10);

      return {
        success: true,
        tags: tags,
        labels: tags,
        objects: tags,
        faces: tags.some(tag => tag.includes('person') || tag.includes('face')),
        text: '',
        confidence: 0.7
      };
    } catch (error) {
      console.error('Imagga analysis error:', error.message);
      return {
        success: false,
        error: error.message,
        tags: []
      };
    }
  }

  // Fallback image analysis when AI services fail
  async analyzeImageWithFallback(imageFilePath) {
    try {
      console.log('🔄 Using fallback analysis...');
      
      // Get file stats for basic analysis
      const stats = fs.statSync(imageFilePath);
      const fileName = path.basename(imageFilePath);
      
      // Generate natural description based on filename and context
      const description = this.generateFallbackImageDescription(fileName, stats);
      const tags = this.generateIntelligentTags(fileName, stats);
      
      return {
        success: true,
        description: description,
        tags: tags,
        labels: tags,
        objects: tags,
        faces: false,
        text: '',
        confidence: 0.6,
        source: 'Fallback'
      };
    } catch (error) {
      console.error('Fallback analysis error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // OpenAI GPT for story generation
  async generateStoryWithGPT(prompt, mediaFiles) {
    try {
      if (!this.openaiApiKey) {
        // Fallback to intelligent story generation without OpenAI
        return this.generateStoryFallback(prompt, mediaFiles);
      }

      const mediaContext = mediaFiles.map(file => 
        `${file.type}: ${file.name}${file.transcription ? ` - ${file.transcription.substring(0, 100)}...` : ''}`
      ).join('\n');

      const fullPrompt = `Create a compelling story based on the following prompt and media files:

PROMPT: ${prompt}

AVAILABLE MEDIA:
${mediaContext}

Please provide:
1. A story title
2. A brief story description
3. Recommended clip selections with timing
4. Story structure with scenes
5. Narrative suggestions

Format the response as JSON with the following structure:
{
  "title": "Story Title",
  "description": "Story description",
  "structure": [
    {
      "scene": "Opening",
      "description": "Scene description",
      "duration": "0:00-0:30",
      "recommendedClips": ["clip1", "clip2"]
    }
  ],
  "recommendations": ["recommendation1", "recommendation2"],
  "totalDuration": "2:30"
}`;

      const response = await axios.post('https://api.openai.com/v1/chat/completions', {
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: 'You are a professional video storyteller. Create engaging narratives from media content.'
          },
          {
            role: 'user',
            content: fullPrompt
          }
        ],
        temperature: 0.7,
        max_tokens: 1000
      }, {
        headers: {
          'Authorization': `Bearer ${this.openaiApiKey}`,
          'Content-Type': 'application/json'
        }
      });

      const content = response.data.choices[0].message.content;
      
      try {
        const storyData = JSON.parse(content);
        return {
          success: true,
          story: storyData
        };
      } catch (parseError) {
        // If JSON parsing fails, return the raw content
        return {
          success: true,
          story: {
            title: 'AI Generated Story',
            description: content,
            structure: [],
            recommendations: []
          }
        };
      }
    } catch (error) {
      console.error('GPT story generation error:', error.message);
      return {
        success: false,
        error: error.message,
        story: null
      };
    }
  }

  // Intelligent story generation fallback (no OpenAI required)
  async generateStoryFallback(prompt, mediaFiles) {
    try {
      // Use StoryMatcher for intelligent media matching
      const matchResult = await this.storyMatcher.matchPromptToMedia(prompt, mediaFiles);
      
      // Analyze media files to understand content
      const mediaAnalysis = mediaFiles.map(file => {
        const tags = file.tags || [];
        const type = file.type;
        const name = file.name;
        
        // Extract key themes from tags
        const themes = [];
        if (tags.some(tag => tag.includes('technology') || tag.includes('electronics'))) {
          themes.push('technology', 'innovation');
        }
        if (tags.some(tag => tag.includes('remote') || tag.includes('control'))) {
          themes.push('control', 'automation');
        }
        if (tags.some(tag => tag.includes('speaker') || tag.includes('audio'))) {
          themes.push('audio', 'sound', 'music');
        }
        if (tags.some(tag => tag.includes('backpack') || tag.includes('travel'))) {
          themes.push('travel', 'adventure', 'portability');
        }
        if (tags.some(tag => tag.includes('rifle') || tag.includes('weapon'))) {
          themes.push('action', 'security', 'protection');
        }
        if (tags.some(tag => tag.includes('website') || tag.includes('internet'))) {
          themes.push('digital', 'connectivity', 'online');
        }
        
        return {
          name,
          type,
          themes: [...new Set(themes)],
          tags
        };
      });

      // Generate story based on prompt and media analysis
      const storyTitle = this.generateStoryTitle(prompt, mediaAnalysis);
      const storyDescription = this.generateStoryDescription(prompt, mediaAnalysis);
      const storyStructure = this.generateStoryStructure(mediaAnalysis, prompt);
      const recommendations = this.generateRecommendations(mediaAnalysis);

      // Add intelligent matching insights
      const matchingInsights = this.generateMatchingInsights(matchResult);

      return {
        success: true,
        story: {
          title: storyTitle,
          description: storyDescription,
          structure: storyStructure,
          recommendations: [...recommendations, ...matchingInsights],
          totalDuration: "2:30",
          mediaAnalysis: mediaAnalysis,
          matchingResult: matchResult
        }
      };
    } catch (error) {
      console.error('Fallback story generation error:', error.message);
      return {
        success: false,
        error: error.message,
        story: null
      };
    }
  }

  // Generate insights from story matching
  generateMatchingInsights(matchResult) {
    const insights = [];
    
    // Add relevance insights
    const highRelevanceCount = matchResult.matches.filter(m => m.relevanceScore > 0.7).length;
    const mediumRelevanceCount = matchResult.matches.filter(m => m.relevanceScore > 0.4 && m.relevanceScore <= 0.7).length;
    
    if (highRelevanceCount > 0) {
      insights.push(`Found ${highRelevanceCount} highly relevant clips (${Math.round(highRelevanceCount / matchResult.matches.length * 100)}% match)`);
    }
    
    if (mediumRelevanceCount > 0) {
      insights.push(`Found ${mediumRelevanceCount} moderately relevant clips for story development`);
    }

    // Add narrative structure insights
    const narrativeRoles = {};
    matchResult.matches.forEach(match => {
      narrativeRoles[match.narrativeRole] = (narrativeRoles[match.narrativeRole] || 0) + 1;
    });

    Object.entries(narrativeRoles).forEach(([role, count]) => {
      insights.push(`${count} clips assigned as ${role} elements`);
    });

    // Add theme insights
    if (matchResult.promptAnalysis.themes.length > 0) {
      insights.push(`Story themes detected: ${matchResult.promptAnalysis.themes.join(', ')}`);
    }

    return insights;
  }

  // Enhanced story generation with intelligent matching
  async generateStoryWithIntelligentMatching(prompt, mediaFiles) {
    try {
      // Use advanced matching for better results
      const matchResult = await this.storyMatcher.advancedMatching(prompt, mediaFiles);
      
      // Generate story based on matched content
      const storyTitle = this.generateStoryTitleFromMatching(prompt, matchResult);
      const storyDescription = this.generateStoryDescriptionFromMatching(prompt, matchResult);
      const storyStructure = this.generateStoryStructureFromMatching(matchResult);
      const recommendations = this.storyMatcher.generateStorySuggestions(matchResult.matches, matchResult.promptAnalysis);

      return {
        success: true,
        story: {
          title: storyTitle,
          description: storyDescription,
          structure: storyStructure,
          recommendations: recommendations,
          totalDuration: "2:30",
          matchingResult: matchResult
        }
      };
    } catch (error) {
      console.error('Intelligent story generation error:', error.message);
      return {
        success: false,
        error: error.message,
        story: null
      };
    }
  }

  // Generate story title from matching results
  generateStoryTitleFromMatching(prompt, matchResult) {
    const themes = matchResult.promptAnalysis.themes;
    const storyType = matchResult.promptAnalysis.storyType;
    
    if (prompt.toLowerCase().includes('city') || prompt.toLowerCase().includes('traffic') || prompt.toLowerCase().includes('cab')) {
      return "Urban Pulse: A City Traffic Adventure";
    }
    if (prompt.toLowerCase().includes('power bank') || prompt.toLowerCase().includes('battery')) {
      return "The Power Bank Chronicles: A Journey of Energy and Innovation";
    }
    if (themes.includes('technology')) {
      return "Tech Revolution: The Future in Your Hands";
    }
    if (themes.includes('travel')) {
      return "The Adventure Begins: A Traveler's Tale";
    }
    if (themes.includes('urban')) {
      return "City Life: Urban Stories and Connections";
    }
    if (themes.includes('nature')) {
      return "Natural Wonders: A Journey Through the Wild";
    }
    
    return "Digital Memories: A Story of Innovation";
  }

  // Generate story description from matching results
  generateStoryDescriptionFromMatching(prompt, matchResult) {
    const themes = matchResult.promptAnalysis.themes;
    const highRelevanceCount = matchResult.matches.filter(m => m.relevanceScore > 0.7).length;
    
    if (prompt.toLowerCase().includes('city') || prompt.toLowerCase().includes('traffic') || prompt.toLowerCase().includes('cab')) {
      return "A dynamic narrative about urban mobility and city life, exploring the intersection of transportation and modern connectivity. This story showcases how city traffic and cab services have transformed urban transportation in an increasingly connected world.";
    }
    
    let description = "A compelling story that weaves together ";
    
    if (themes.includes('technology')) {
      description += "cutting-edge technology and innovation, ";
    }
    if (themes.includes('travel')) {
      description += "adventure and exploration, ";
    }
    if (themes.includes('urban')) {
      description += "city life and urban dynamics, ";
    }
    if (themes.includes('nature')) {
      description += "natural beauty and environmental connection, ";
    }
    if (themes.includes('people')) {
      description += "human stories and personal connections, ";
    }
    
    description += `featuring ${highRelevanceCount} highly relevant media clips that perfectly capture the essence of your story.`;
    
    return description;
  }

  // Generate story structure from matching results
  generateStoryStructureFromMatching(matchResult) {
    const structure = [];
    const narrativeStructure = matchResult.storyStructure;
    
    // Build structure based on narrative roles
    if (narrativeStructure.introduction.length > 0) {
      structure.push({
        scene: "Introduction",
        description: "Set the stage and introduce key elements",
        duration: "0:00-0:30",
        recommendedClips: narrativeStructure.introduction.slice(0, 2).map(m => m.mediaFile.name)
      });
    }
    
    if (narrativeStructure.establishing.length > 0) {
      structure.push({
        scene: "Establishing",
        description: "Provide context and establish the world",
        duration: "0:30-0:45",
        recommendedClips: narrativeStructure.establishing.slice(0, 1).map(m => m.mediaFile.name)
      });
    }
    
    if (narrativeStructure.development.length > 0) {
      structure.push({
        scene: "Development",
        description: "Build tension and explore central themes",
        duration: "0:45-1:30",
        recommendedClips: narrativeStructure.development.slice(0, 3).map(m => m.mediaFile.name)
      });
    }
    
    if (narrativeStructure.climax.length > 0) {
      structure.push({
        scene: "Climax",
        description: "The most dramatic and impactful moment",
        duration: "1:30-2:00",
        recommendedClips: narrativeStructure.climax.slice(0, 2).map(m => m.mediaFile.name)
      });
    }
    
    if (narrativeStructure.resolution.length > 0) {
      structure.push({
        scene: "Resolution",
        description: "Wrap up with a satisfying conclusion",
        duration: "2:00-2:30",
        recommendedClips: narrativeStructure.resolution.slice(0, 1).map(m => m.mediaFile.name)
      });
    }
    
    return structure;
  }

  // Generate story title based on prompt and media
  generateStoryTitle(prompt, mediaAnalysis) {
    const themes = mediaAnalysis.flatMap(m => m.themes);
    const uniqueThemes = [...new Set(themes)];
    
    if (prompt.toLowerCase().includes('power bank') || prompt.toLowerCase().includes('battery')) {
      return "The Power Bank Chronicles: A Journey of Energy and Innovation";
    }
    if (prompt.toLowerCase().includes('city') || prompt.toLowerCase().includes('traffic') || prompt.toLowerCase().includes('cab')) {
      return "Urban Pulse: A City Traffic Adventure";
    }
    if (uniqueThemes.includes('technology')) {
      return "Tech Revolution: The Future in Your Hands";
    }
    if (uniqueThemes.includes('audio')) {
      return "Sound Waves: A Musical Adventure";
    }
    if (uniqueThemes.includes('travel')) {
      return "The Adventure Begins: A Traveler's Tale";
    }
    
    return "Digital Memories: A Story of Innovation";
  }

  // Generate story description
  generateStoryDescription(prompt, mediaAnalysis) {
    const themes = mediaAnalysis.flatMap(m => m.themes);
    const uniqueThemes = [...new Set(themes)];
    
    if (prompt.toLowerCase().includes('power bank') || prompt.toLowerCase().includes('battery')) {
      return "A compelling narrative about portable power solutions, exploring the intersection of technology and convenience. This story showcases how power banks have revolutionized our ability to stay connected in an increasingly mobile world.";
    }
    if (prompt.toLowerCase().includes('city') || prompt.toLowerCase().includes('traffic') || prompt.toLowerCase().includes('cab')) {
      return "A dynamic narrative about urban mobility and city life, exploring the intersection of transportation and modern connectivity. This story showcases how city traffic and cab services have transformed urban transportation in an increasingly connected world.";
    }
    
    let description = "A dynamic story that weaves together ";
    if (uniqueThemes.includes('technology')) {
      description += "cutting-edge technology and innovation, ";
    }
    if (uniqueThemes.includes('audio')) {
      description += "the power of sound and music, ";
    }
    if (uniqueThemes.includes('travel')) {
      description += "adventure and exploration, ";
    }
    if (uniqueThemes.includes('digital')) {
      description += "digital connectivity and online experiences, ";
    }
    
    description += "creating a rich tapestry of modern life and human connection.";
    return description;
  }

  // Generate story structure
  generateStoryStructure(mediaAnalysis, prompt) {
    const themes = mediaAnalysis.flatMap(m => m.themes);
    const uniqueThemes = [...new Set(themes)];
    
    const structure = [
      {
        scene: "Opening",
        description: "Establish the world and introduce key elements",
        duration: "0:00-0:30",
        recommendedClips: mediaAnalysis.slice(0, 2).map(m => m.name)
      },
      {
        scene: "Development",
        description: "Build tension and explore the central themes",
        duration: "0:30-1:15",
        recommendedClips: mediaAnalysis.slice(1, 3).map(m => m.name)
      },
      {
        scene: "Climax",
        description: "The most dramatic and impactful moment",
        duration: "1:15-2:00",
        recommendedClips: mediaAnalysis.slice(-2).map(m => m.name)
      },
      {
        scene: "Resolution",
        description: "Wrap up with a satisfying conclusion",
        duration: "2:00-2:30",
        recommendedClips: mediaAnalysis.slice(-1).map(m => m.name)
      }
    ];

    // Customize based on themes
    if (uniqueThemes.includes('technology')) {
      structure[1].description = "Showcase technological innovation and its impact";
    }
    if (uniqueThemes.includes('audio')) {
      structure[1].description = "Explore the power of sound and musical expression";
    }
    if (uniqueThemes.includes('travel')) {
      structure[1].description = "Embark on a journey of discovery and adventure";
    }
    if (uniqueThemes.includes('digital') || uniqueThemes.includes('connectivity')) {
      structure[1].description = "Explore the power of connectivity and digital innovation";
    }
    if (prompt.toLowerCase().includes('city') || prompt.toLowerCase().includes('traffic') || prompt.toLowerCase().includes('cab')) {
      structure[1].description = "Navigate through the bustling city streets and urban chaos";
    }

    return structure;
  }

  // Generate recommendations
  generateRecommendations(mediaAnalysis) {
    const recommendations = [];
    const themes = mediaAnalysis.flatMap(m => m.themes);
    const uniqueThemes = [...new Set(themes)];

    recommendations.push("Use clips with clear visual impact for maximum engagement");
    recommendations.push("Include wide shots for establishing context and close-ups for emotional impact");
    recommendations.push("Ensure smooth transitions between scenes for natural flow");

    if (uniqueThemes.includes('technology')) {
      recommendations.push("Highlight technological features and innovation aspects");
    }
    if (uniqueThemes.includes('audio')) {
      recommendations.push("Emphasize audio quality and sound design elements");
    }
    if (uniqueThemes.includes('travel')) {
      recommendations.push("Showcase portability and adventure elements");
    }

    return recommendations;
  }

  // Fallback to simulation if AI services are not available
  async simulateAIProcessing(fileInfo) {
    console.log('Using simulated AI processing...');
    
    if (fileInfo.type === 'video') {
      await new Promise(resolve => setTimeout(resolve, 2000));
      fileInfo.transcription = `Simulated transcription for ${fileInfo.name}. This is a demo transcription that would normally be processed by Whisper or AssemblyAI.`;
    }
    
    await new Promise(resolve => setTimeout(resolve, 1000));
    fileInfo.tags = ['simulated', 'ai-generated', 'demo', 'memory'];
    fileInfo.aiProcessed = true;
    fileInfo.processingStatus = 'completed';
    
    return fileInfo;
  }

  // Generate descriptive image analysis
  generateImageDescription(labels, predictions) {
    if (!labels || labels.length === 0) {
      return "An image with unclear content";
    }

    // Filter out low-confidence predictions but keep all meaningful objects
    const highConfidencePredictions = predictions.filter(p => p.score > 0.4);
    const mediumConfidencePredictions = predictions.filter(p => p.score > 0.2 && p.score <= 0.4);
    
    // Get unique labels from all confidence levels
    const primaryLabels = [...new Set(highConfidencePredictions.map(p => p.label))];
    const secondaryLabels = [...new Set(mediumConfidencePredictions.map(p => p.label))];
    
    // Filter out redundant labels but keep comprehensive description
    const filteredPrimaryLabels = this.filterConflictingLabels(primaryLabels);
    const filteredSecondaryLabels = this.filterConflictingLabels(secondaryLabels);
    
    const confidence = predictions[0]?.score || 0;
    
    let description = "This image contains ";
    
    // Comprehensive description of all detected objects
    if (filteredPrimaryLabels.length === 0) {
      description += "various objects";
    } else if (filteredPrimaryLabels.length === 1) {
      description += `a ${filteredPrimaryLabels[0]}`;
    } else if (filteredPrimaryLabels.length === 2) {
      description += `a ${filteredPrimaryLabels[0]} and a ${filteredPrimaryLabels[1]}`;
    } else if (filteredPrimaryLabels.length === 3) {
      description += `a ${filteredPrimaryLabels[0]}, a ${filteredPrimaryLabels[1]}, and a ${filteredPrimaryLabels[2]}`;
    } else {
      const mainObjects = filteredPrimaryLabels.slice(0, 3);
      description += `a ${mainObjects[0]}, a ${mainObjects[1]}, and a ${mainObjects[2]}`;
      if (filteredPrimaryLabels.length > 3) {
        description += `, along with other elements`;
      }
    }

    // Add secondary objects if they provide additional context
    if (filteredSecondaryLabels.length > 0 && filteredPrimaryLabels.length < 3) {
      const additionalObjects = filteredSecondaryLabels.slice(0, 2);
      if (additionalObjects.length > 0) {
        description += `, plus ${additionalObjects.join(' and ')}`;
      }
    }

    // Add comprehensive context based on all detected objects
    const allLabels = [...filteredPrimaryLabels, ...filteredSecondaryLabels];
    
    if (allLabels.some(label => label.includes('person') || label.includes('people'))) {
      description += " with people present";
    }
    
    if (allLabels.some(label => label.includes('car') || label.includes('vehicle') || label.includes('taxi'))) {
      description += " featuring transportation";
    }
    
    if (allLabels.some(label => label.includes('building') || label.includes('house'))) {
      description += " in an urban setting";
    }
    
    if (allLabels.some(label => label.includes('tree') || label.includes('plant'))) {
      description += " in a natural environment";
    }
    
    if (allLabels.some(label => label.includes('food') || label.includes('meal'))) {
      description += " showing food or dining";
    }
    
    if (allLabels.some(label => label.includes('phone') || label.includes('device'))) {
      description += " with technology elements";
    }
    
    if (allLabels.some(label => label.includes('animal') || label.includes('dog') || label.includes('cat'))) {
      description += " with animals";
    }
    
    if (allLabels.some(label => label.includes('water') || label.includes('ocean') || label.includes('sea'))) {
      description += " near water";
    }
    
    if (allLabels.some(label => label.includes('mountain') || label.includes('hill'))) {
      description += " in a mountainous area";
    }
    
    if (allLabels.some(label => label.includes('street') || label.includes('road'))) {
      description += " on a street or road";
    }
    
    if (allLabels.some(label => label.includes('indoor') || label.includes('room'))) {
      description += " in an indoor setting";
    }
    
    if (allLabels.some(label => label.includes('outdoor') || label.includes('park'))) {
      description += " in an outdoor setting";
    }

    description += `. Confidence: ${Math.round(confidence * 100)}%`;
    
    return description;
  }

  // Filter out conflicting or redundant labels
  filterConflictingLabels(labels) {
    const filtered = [];
    const seenCategories = new Set();
    
    for (const label of labels) {
      // Skip if we already have a similar category
      if (this.isConflictingLabel(label, seenCategories)) {
        continue;
      }
      
      // Clean up the label (remove redundant parts)
      const cleanLabel = this.cleanLabel(label);
      if (cleanLabel && !filtered.includes(cleanLabel)) {
        filtered.push(cleanLabel);
        this.addCategoryToSeen(label, seenCategories);
      }
    }
    
    return filtered;
  }

  // Check if a label conflicts with already seen categories
  isConflictingLabel(label, seenCategories) {
    const labelLower = label.toLowerCase();
    
    // Vehicle categories
    if (labelLower.includes('car') || labelLower.includes('taxi') || labelLower.includes('vehicle')) {
      if (seenCategories.has('vehicle')) return true;
    }
    
    // Person categories
    if (labelLower.includes('person') || labelLower.includes('people')) {
      if (seenCategories.has('person')) return true;
    }
    
    // Building categories
    if (labelLower.includes('building') || labelLower.includes('house')) {
      if (seenCategories.has('building')) return true;
    }
    
    // Technology categories
    if (labelLower.includes('phone') || labelLower.includes('device') || labelLower.includes('computer')) {
      if (seenCategories.has('technology')) return true;
    }
    
    return false;
  }

  // Clean up label text
  cleanLabel(label) {
    // Remove redundant parts like "garbage truck, dustcart" -> "garbage truck"
    if (label.includes(',')) {
      return label.split(',')[0].trim();
    }
    
    // Remove unnecessary prefixes
    const clean = label
      .replace(/^(a |an |the )/i, '')
      .replace(/\s+/g, ' ')
      .trim();
    
    return clean;
  }

  // Add category to seen set
  addCategoryToSeen(label, seenCategories) {
    const labelLower = label.toLowerCase();
    
    if (labelLower.includes('car') || labelLower.includes('taxi') || labelLower.includes('vehicle')) {
      seenCategories.add('vehicle');
    } else if (labelLower.includes('person') || labelLower.includes('people')) {
      seenCategories.add('person');
    } else if (labelLower.includes('building') || labelLower.includes('house')) {
      seenCategories.add('building');
    } else if (labelLower.includes('phone') || labelLower.includes('device') || labelLower.includes('computer')) {
      seenCategories.add('technology');
    }
  }

  // Generate detailed image analysis
  generateDetailedImageAnalysis(labels, predictions) {
    const analysis = {
      primaryObjects: [],
      secondaryObjects: [],
      scene: '',
      mood: '',
      colors: [],
      composition: '',
      context: ''
    };

    // Use filtered labels for comprehensive analysis
    const highConfidencePredictions = predictions.filter(p => p.score > 0.4);
    const mediumConfidencePredictions = predictions.filter(p => p.score > 0.2 && p.score <= 0.4);
    
    const primaryLabels = [...new Set(highConfidencePredictions.map(p => p.label))];
    const secondaryLabels = [...new Set(mediumConfidencePredictions.map(p => p.label))];
    
    // Filter and clean labels
    const filteredPrimaryLabels = this.filterConflictingLabels(primaryLabels);
    const filteredSecondaryLabels = this.filterConflictingLabels(secondaryLabels);

    // Comprehensive object analysis
    analysis.primaryObjects = filteredPrimaryLabels.slice(0, 5); // Include up to 5 primary objects
    analysis.secondaryObjects = filteredSecondaryLabels.slice(0, 5); // Include up to 5 secondary objects

    // Determine scene type based on all detected objects
    const allLabels = [...filteredPrimaryLabels, ...filteredSecondaryLabels];
    
    if (allLabels.some(l => l.includes('person') || l.includes('people'))) {
      analysis.scene = 'People/Portrait';
    } else if (allLabels.some(l => l.includes('car') || l.includes('vehicle') || l.includes('taxi'))) {
      analysis.scene = 'Transportation';
    } else if (allLabels.some(l => l.includes('building') || l.includes('house'))) {
      analysis.scene = 'Urban/Architecture';
    } else if (allLabels.some(l => l.includes('tree') || l.includes('plant'))) {
      analysis.scene = 'Nature/Landscape';
    } else if (allLabels.some(l => l.includes('food') || l.includes('meal'))) {
      analysis.scene = 'Food/Dining';
    } else if (allLabels.some(l => l.includes('phone') || l.includes('device'))) {
      analysis.scene = 'Technology';
    } else if (allLabels.some(l => l.includes('water') || l.includes('ocean'))) {
      analysis.scene = 'Water/Marine';
    } else if (allLabels.some(l => l.includes('mountain') || l.includes('hill'))) {
      analysis.scene = 'Mountain/Terrain';
    } else {
      analysis.scene = 'General';
    }

    // Determine mood based on all detected objects
    if (allLabels.some(l => l.includes('person') && l.includes('smile'))) {
      analysis.mood = 'Happy/Positive';
    } else if (allLabels.some(l => l.includes('person'))) {
      analysis.mood = 'Human/Personal';
    } else if (allLabels.some(l => l.includes('nature'))) {
      analysis.mood = 'Peaceful/Natural';
    } else if (allLabels.some(l => l.includes('technology'))) {
      analysis.mood = 'Modern/Technical';
    } else if (allLabels.some(l => l.includes('water'))) {
      analysis.mood = 'Calm/Serene';
    } else if (allLabels.some(l => l.includes('mountain'))) {
      analysis.mood = 'Adventurous/Dramatic';
    } else {
      analysis.mood = 'Neutral';
    }

    // Determine context based on all detected objects
    if (allLabels.some(l => l.includes('office') || l.includes('work'))) {
      analysis.context = 'Professional/Work';
    } else if (allLabels.some(l => l.includes('home') || l.includes('house'))) {
      analysis.context = 'Domestic/Home';
    } else if (allLabels.some(l => l.includes('outdoor') || l.includes('nature'))) {
      analysis.context = 'Outdoor/Recreation';
    } else if (allLabels.some(l => l.includes('food') || l.includes('restaurant'))) {
      analysis.context = 'Social/Dining';
    } else if (allLabels.some(l => l.includes('water') || l.includes('beach'))) {
      analysis.context = 'Waterfront/Coastal';
    } else if (allLabels.some(l => l.includes('mountain') || l.includes('hiking'))) {
      analysis.context = 'Adventure/Exploration';
    } else if (allLabels.some(l => l.includes('street') || l.includes('road'))) {
      analysis.context = 'Urban/Street';
    } else {
      analysis.context = 'General';
    }

    return analysis;
  }

  // Generate natural fallback image description
  generateFallbackImageDescription(fileName, stats) {
    const fileExtension = path.extname(fileName).toLowerCase();
    const baseName = path.basename(fileName, fileExtension).toLowerCase();
    
    // Extract keywords from filename
    const keywords = baseName.split(/[_\-\s]+/).filter(word => word.length > 2);
    
    // Common scene patterns
    if (keywords.some(k => k.includes('car') || k.includes('taxi') || k.includes('vehicle'))) {
      return "A photo of a vehicle on the street";
    }
    
    if (keywords.some(k => k.includes('building') || k.includes('house') || k.includes('office'))) {
      return "A photo of a building in an urban area";
    }
    
    if (keywords.some(k => k.includes('tree') || k.includes('plant') || k.includes('nature'))) {
      return "A photo of nature in an outdoor setting";
    }
    
    if (keywords.some(k => k.includes('person') || k.includes('people') || k.includes('portrait'))) {
      return "A photo of people";
    }
    
    if (keywords.some(k => k.includes('food') || k.includes('meal') || k.includes('dining'))) {
      return "A photo of food in a dining setting";
    }
    
    if (keywords.some(k => k.includes('water') || k.includes('ocean') || k.includes('sea'))) {
      return "A photo near water";
    }
    
    if (keywords.some(k => k.includes('mountain') || k.includes('hill') || k.includes('landscape'))) {
      return "A photo of a landscape in a natural setting";
    }
    
    if (keywords.some(k => k.includes('street') || k.includes('road') || k.includes('urban'))) {
      return "A photo of an urban street scene";
    }
    
    if (keywords.some(k => k.includes('indoor') || k.includes('room') || k.includes('interior'))) {
      return "A photo of an indoor setting";
    }
    
    if (keywords.some(k => k.includes('outdoor') || k.includes('park') || k.includes('garden'))) {
      return "A photo of an outdoor setting";
    }
    
    // Default based on file size and type
    if (stats.size > 5000000) { // Large file
      return "A high-quality photo with detailed elements";
    } else if (stats.size > 1000000) { // Medium file
      return "A photo showing various objects";
    } else { // Small file
      return "A photo with various elements";
    }
  }

  // Generate intelligent tags based on filename
  generateIntelligentTags(fileName, stats) {
    const name = fileName.toLowerCase();
    const tags = ['image', 'media', 'file'];
    
    // Add content-based tags
    if (name.includes('person') || name.includes('people') || name.includes('portrait')) {
      tags.push('people', 'human', 'portrait');
    }
    if (name.includes('car') || name.includes('vehicle') || name.includes('transport')) {
      tags.push('transportation', 'vehicle', 'automobile');
    }
    if (name.includes('building') || name.includes('house') || name.includes('architecture')) {
      tags.push('architecture', 'building', 'structure');
    }
    if (name.includes('nature') || name.includes('landscape') || name.includes('outdoor')) {
      tags.push('nature', 'landscape', 'outdoor');
    }
    if (name.includes('food') || name.includes('meal') || name.includes('dining')) {
      tags.push('food', 'dining', 'cuisine');
    }
    if (name.includes('tech') || name.includes('device') || name.includes('electronic')) {
      tags.push('technology', 'electronics', 'device');
    }
    if (name.includes('work') || name.includes('office') || name.includes('business')) {
      tags.push('business', 'professional', 'work');
    }
    
    // Add size-based tags
    if (stats.size > 5000000) {
      tags.push('high-resolution', 'detailed');
    } else if (stats.size > 1000000) {
      tags.push('medium-resolution');
    } else {
      tags.push('standard-resolution');
    }
    
    return [...new Set(tags)];
  }

  // Enhanced image analysis with BLIP for natural descriptions
  async analyzeImageWithBLIP(imagePath) {
    try {
      const response = await fetch(
        "https://api-inference.huggingface.co/models/Salesforce/blip-image-captioning-base",
        {
          headers: {
            Authorization: `Bearer ${process.env.HUGGING_FACE_TOKEN}`,
          },
          method: "POST",
          body: await this.imageToBase64(imagePath),
        }
      );

      if (!response.ok) {
        throw new Error(`BLIP API error: ${response.statusText}`);
      }

      const result = await response.json();
      
      if (Array.isArray(result) && result.length > 0) {
        const caption = result[0].generated_text;
        
        // Clean and enhance the caption
        const enhancedCaption = this.enhanceBLIPCaption(caption);
        
        return {
          success: true,
          description: enhancedCaption,
          confidence: 0.9,
          source: 'BLIP'
        };
      } else {
        throw new Error('No caption generated');
      }
    } catch (error) {
      console.error('BLIP analysis error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Enhance BLIP caption to be more natural and descriptive
  enhanceBLIPCaption(caption) {
    // Clean up the caption
    let enhanced = caption
      .replace(/^a |^an |^the /i, '') // Remove articles from start
      .replace(/\.$/, '') // Remove trailing period
      .trim();

    // Make it more natural and descriptive
    if (enhanced.includes('sitting') || enhanced.includes('parked')) {
      enhanced = enhanced.replace('sitting', 'parked');
      enhanced = enhanced.replace('parked', 'parked');
    }

    // Add context based on content
    if (enhanced.includes('car') || enhanced.includes('vehicle') || enhanced.includes('taxi')) {
      if (!enhanced.includes('street') && !enhanced.includes('road')) {
        enhanced += ' on the street';
      }
    }

    if (enhanced.includes('building') || enhanced.includes('house')) {
      if (!enhanced.includes('city') && !enhanced.includes('urban')) {
        enhanced += ' in an urban area';
      }
    }

    if (enhanced.includes('tree') || enhanced.includes('plant')) {
      if (!enhanced.includes('nature') && !enhanced.includes('outdoor')) {
        enhanced += ' in a natural setting';
      }
    }

    // Capitalize first letter
    enhanced = enhanced.charAt(0).toUpperCase() + enhanced.slice(1);

    return enhanced;
  }

  // Convert image to base64 for API
  async imageToBase64(imagePath) {
    const fs = require('fs').promises;
    const imageBuffer = await fs.readFile(imagePath);
    const base64Image = imageBuffer.toString('base64');
    return JSON.stringify({ image: base64Image });
  }

  // Extract tags from a natural description string
  extractTagsFromDescription(description) {
    const tags = [];
    const lowerCaseDescription = description.toLowerCase();

    // Common keywords for tags
    if (lowerCaseDescription.includes('person') || lowerCaseDescription.includes('people') || lowerCaseDescription.includes('portrait')) {
      tags.push('people', 'human', 'portrait');
    }
    if (lowerCaseDescription.includes('car') || lowerCaseDescription.includes('vehicle') || lowerCaseDescription.includes('transport')) {
      tags.push('transportation', 'vehicle', 'automobile');
    }
    if (lowerCaseDescription.includes('building') || lowerCaseDescription.includes('house') || lowerCaseDescription.includes('architecture')) {
      tags.push('architecture', 'building', 'structure');
    }
    if (lowerCaseDescription.includes('nature') || lowerCaseDescription.includes('landscape') || lowerCaseDescription.includes('outdoor')) {
      tags.push('nature', 'landscape', 'outdoor');
    }
    if (lowerCaseDescription.includes('food') || lowerCaseDescription.includes('meal') || lowerCaseDescription.includes('dining')) {
      tags.push('food', 'dining', 'cuisine');
    }
    if (lowerCaseDescription.includes('tech') || lowerCaseDescription.includes('device') || lowerCaseDescription.includes('electronic')) {
      tags.push('technology', 'electronics', 'device');
    }
    if (lowerCaseDescription.includes('work') || lowerCaseDescription.includes('office') || lowerCaseDescription.includes('business')) {
      tags.push('business', 'professional', 'work');
    }

    // Add more specific tags based on description
    if (lowerCaseDescription.includes('dog') || lowerCaseDescription.includes('cat') || lowerCaseDescription.includes('animal')) {
      tags.push('pet', 'animal', 'wildlife');
    }
    if (lowerCaseDescription.includes('water') || lowerCaseDescription.includes('ocean') || lowerCaseDescription.includes('sea')) {
      tags.push('water', 'aquatic');
    }
    if (lowerCaseDescription.includes('mountain') || lowerCaseDescription.includes('hill')) {
      tags.push('mountain', 'terrain');
    }
    if (lowerCaseDescription.includes('street') || lowerCaseDescription.includes('road')) {
      tags.push('street', 'urban');
    }
    if (lowerCaseDescription.includes('indoor') || lowerCaseDescription.includes('room')) {
      tags.push('indoor', 'interior');
    }
    if (lowerCaseDescription.includes('outdoor') || lowerCaseDescription.includes('park')) {
      tags.push('outdoor', 'exterior');
    }

    return [...new Set(tags)];
  }

  // Determine scene from filename
  determineSceneFromFilename(fileName) {
    const name = fileName.toLowerCase();
    
    if (name.includes('person') || name.includes('people') || name.includes('portrait')) {
      return 'People/Portrait';
    } else if (name.includes('car') || name.includes('vehicle') || name.includes('transport')) {
      return 'Transportation';
    } else if (name.includes('building') || name.includes('house') || name.includes('architecture')) {
      return 'Urban/Architecture';
    } else if (name.includes('nature') || name.includes('landscape') || name.includes('outdoor')) {
      return 'Nature/Landscape';
    } else if (name.includes('food') || name.includes('meal') || name.includes('dining')) {
      return 'Food/Dining';
    } else if (name.includes('tech') || name.includes('device') || name.includes('electronic')) {
      return 'Technology';
    } else if (name.includes('work') || name.includes('office') || name.includes('business')) {
      return 'Professional/Work';
    } else {
      return 'General';
    }
  }

  // Generate natural, Google-like image description
  generateNaturalDescription(labels, predictions) {
    if (!labels || labels.length === 0) {
      return "A photo with various elements";
    }

    // Filter high-confidence predictions
    const highConfidencePredictions = predictions.filter(p => p.score > 0.5);
    const mainObjects = highConfidencePredictions.slice(0, 3);
    
    if (mainObjects.length === 0) {
      return "A photo showing various objects";
    }

    let description = "A photo of ";
    
    if (mainObjects.length === 1) {
      description += this.naturalizeObject(mainObjects[0].label);
    } else if (mainObjects.length === 2) {
      description += `${this.naturalizeObject(mainObjects[0].label)} and ${this.naturalizeObject(mainObjects[1].label)}`;
    } else {
      description += `${this.naturalizeObject(mainObjects[0].label)}, ${this.naturalizeObject(mainObjects[1].label)}, and ${this.naturalizeObject(mainObjects[2].label)}`;
    }

    // Add natural context
    const allLabels = labels.map(l => l.toLowerCase());
    
    if (allLabels.some(l => l.includes('car') || l.includes('vehicle') || l.includes('taxi'))) {
      description += " on the street";
    }
    
    if (allLabels.some(l => l.includes('building') || l.includes('house'))) {
      description += " in an urban area";
    }
    
    if (allLabels.some(l => l.includes('tree') || l.includes('plant'))) {
      description += " in a natural setting";
    }
    
    if (allLabels.some(l => l.includes('person') || l.includes('people'))) {
      description += " with people";
    }
    
    if (allLabels.some(l => l.includes('food') || l.includes('meal'))) {
      description += " in a dining setting";
    }
    
    if (allLabels.some(l => l.includes('water') || l.includes('ocean'))) {
      description += " near water";
    }
    
    if (allLabels.some(l => l.includes('mountain') || l.includes('hill'))) {
      description += " in a mountainous area";
    }

    return description;
  }

  // Convert technical labels to natural language
  naturalizeObject(label) {
    const naturalMap = {
      'car': 'a car',
      'taxi': 'a taxi',
      'cab': 'a taxi',
      'hack': 'a taxi',
      'taxicab': 'a taxi',
      'limousine': 'a limousine',
      'limo': 'a limousine',
      'truck': 'a truck',
      'garbage truck': 'a garbage truck',
      'dustcart': 'a garbage truck',
      'bus': 'a bus',
      'building': 'a building',
      'house': 'a house',
      'tree': 'a tree',
      'plant': 'a plant',
      'person': 'a person',
      'people': 'people',
      'dog': 'a dog',
      'cat': 'a cat',
      'phone': 'a phone',
      'computer': 'a computer',
      'food': 'food',
      'meal': 'a meal',
      'book': 'a book',
      'chair': 'a chair',
      'table': 'a table',
      'street': 'a street',
      'road': 'a road',
      'water': 'water',
      'ocean': 'the ocean',
      'mountain': 'a mountain',
      'hill': 'a hill'
    };

    // Clean the label and try to match
    const cleanLabel = label.toLowerCase().replace(/[^a-z\s]/g, '').trim();
    
    // First try exact match
    if (naturalMap[cleanLabel]) {
      return naturalMap[cleanLabel];
    }
    
    // Try to find partial matches for compound words
    for (const [key, value] of Object.entries(naturalMap)) {
      if (cleanLabel.includes(key) || key.includes(cleanLabel)) {
        return value;
      }
    }
    
    // If no match found, return a clean version
    const words = cleanLabel.split(/\s+/).filter(word => word.length > 0);
    if (words.length === 0) {
      return 'an object';
    }
    
    // Take the first meaningful word
    const firstWord = words[0];
    return naturalMap[firstWord] || `a ${firstWord}`;
  }
}

module.exports = AIServices; 