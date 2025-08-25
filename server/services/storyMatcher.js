const natural = require('natural');
const tokenizer = new natural.WordTokenizer();

class StoryMatcher {
  constructor() {
    // Predefined narrative roles for story structure
    this.narrativeRoles = {
      establishing: ['establishing shot', 'wide shot', 'landscape', 'cityscape', 'overview'],
      introduction: ['opening', 'beginning', 'start', 'intro', 'hook'],
      development: ['action', 'movement', 'activity', 'process', 'progress'],
      climax: ['dramatic', 'intense', 'peak', 'highlight', 'moment'],
      resolution: ['ending', 'conclusion', 'finale', 'wrap-up', 'closing'],
      transition: ['bridge', 'connection', 'flow', 'smooth', 'transition']
    };

    // Story themes and their associated keywords
    this.storyThemes = {
      technology: ['tech', 'device', 'computer', 'phone', 'digital', 'innovation', 'future'],
      travel: ['journey', 'adventure', 'exploration', 'destination', 'trip', 'travel'],
      urban: ['city', 'urban', 'street', 'traffic', 'building', 'metropolitan'],
      nature: ['outdoor', 'landscape', 'nature', 'environment', 'wildlife', 'scenic'],
      people: ['person', 'human', 'portrait', 'face', 'people', 'crowd'],
      action: ['movement', 'dynamic', 'energetic', 'fast', 'active', 'sport'],
      emotion: ['emotional', 'feeling', 'mood', 'atmosphere', 'sentiment'],
      business: ['professional', 'work', 'office', 'meeting', 'corporate'],
      lifestyle: ['daily', 'routine', 'lifestyle', 'home', 'personal'],
      culture: ['cultural', 'traditional', 'heritage', 'art', 'music', 'festival']
    };

    // Prompt patterns for different story types
    this.promptPatterns = {
      travel: /(travel|journey|trip|adventure|explore|visit|destination)/i,
      technology: /(tech|device|innovation|digital|future|smart|app)/i,
      urban: /(city|urban|street|traffic|metropolitan|downtown)/i,
      nature: /(nature|outdoor|landscape|environment|wildlife|scenic)/i,
      people: /(people|person|human|portrait|face|crowd)/i,
      action: /(action|movement|dynamic|energetic|sport|activity)/i,
      emotion: /(emotion|feeling|mood|atmosphere|sentiment)/i,
      business: /(business|work|professional|office|corporate|meeting)/i,
      lifestyle: /(lifestyle|daily|routine|home|personal|life)/i,
      culture: /(culture|traditional|heritage|art|music|festival)/i
    };
  }

  // Analyze user prompt and extract key information
  analyzePrompt(prompt) {
    const tokens = tokenizer.tokenize(prompt.toLowerCase());
    const analysis = {
      keywords: [],
      themes: [],
      intent: '',
      storyType: '',
      narrativeElements: [],
      confidence: 0
    };

    // Extract keywords
    analysis.keywords = tokens.filter(token => token.length > 2);

    // Identify themes
    for (const [theme, keywords] of Object.entries(this.storyThemes)) {
      const matches = analysis.keywords.filter(keyword => 
        keywords.some(themeKeyword => keyword.includes(themeKeyword))
      );
      if (matches.length > 0) {
        analysis.themes.push(theme);
      }
    }

    // Identify story type from prompt patterns
    for (const [type, pattern] of Object.entries(this.promptPatterns)) {
      if (pattern.test(prompt)) {
        analysis.storyType = type;
        break;
      }
    }

    // Determine intent
    if (prompt.includes('create') || prompt.includes('make') || prompt.includes('generate')) {
      analysis.intent = 'creation';
    } else if (prompt.includes('find') || prompt.includes('search') || prompt.includes('show')) {
      analysis.intent = 'discovery';
    } else if (prompt.includes('edit') || prompt.includes('modify') || prompt.includes('change')) {
      analysis.intent = 'modification';
    } else {
      analysis.intent = 'creation'; // Default
    }

    // Calculate confidence based on keyword density and theme matches
    analysis.confidence = Math.min(1, (analysis.keywords.length * 0.1) + (analysis.themes.length * 0.2));

    return analysis;
  }

  // Calculate relevance score between prompt and media file
  calculateRelevanceScore(promptAnalysis, mediaFile) {
    let score = 0;
    const tags = mediaFile.tags || [];
    const name = mediaFile.name || '';
    const transcription = mediaFile.transcription || '';

    // Theme matching (highest weight)
    for (const theme of promptAnalysis.themes) {
      if (tags.some(tag => this.storyThemes[theme]?.some(themeKeyword => tag.includes(themeKeyword)))) {
        score += 0.4;
      }
    }

    // Keyword matching in tags
    const keywordMatches = promptAnalysis.keywords.filter(keyword =>
      tags.some(tag => tag.toLowerCase().includes(keyword))
    );
    score += (keywordMatches.length / promptAnalysis.keywords.length) * 0.3;

    // Name matching
    const nameMatches = promptAnalysis.keywords.filter(keyword =>
      name.toLowerCase().includes(keyword)
    );
    score += (nameMatches.length / promptAnalysis.keywords.length) * 0.2;

    // Transcription matching (for videos)
    if (transcription) {
      const transcriptionMatches = promptAnalysis.keywords.filter(keyword =>
        transcription.toLowerCase().includes(keyword)
      );
      score += (transcriptionMatches.length / promptAnalysis.keywords.length) * 0.1;
    }

    return Math.min(1, score);
  }

  // Assign narrative roles to media files
  assignNarrativeRole(mediaFile, promptAnalysis, relevanceScore) {
    const tags = mediaFile.tags || [];
    const name = mediaFile.name || '';

    // Determine role based on content and context
    let role = 'development'; // Default role

    // Check for establishing shots
    if (tags.some(tag => this.narrativeRoles.establishing.some(roleKeyword => tag.includes(roleKeyword)))) {
      role = 'establishing';
    }
    // Check for introduction elements
    else if (tags.some(tag => this.narrativeRoles.introduction.some(roleKeyword => tag.includes(roleKeyword)))) {
      role = 'introduction';
    }
    // Check for climax elements
    else if (tags.some(tag => this.narrativeRoles.climax.some(roleKeyword => tag.includes(roleKeyword)))) {
      role = 'climax';
    }
    // Check for resolution elements
    else if (tags.some(tag => this.narrativeRoles.resolution.some(roleKeyword => tag.includes(roleKeyword)))) {
      role = 'resolution';
    }
    // Check for transition elements
    else if (tags.some(tag => this.narrativeRoles.transition.some(roleKeyword => tag.includes(roleKeyword)))) {
      role = 'transition';
    }

    // Adjust role based on relevance score
    if (relevanceScore > 0.8) {
      if (role === 'development') role = 'climax';
    } else if (relevanceScore < 0.3) {
      role = 'transition';
    }

    return role;
  }

  // Match prompt to media files with intelligent scoring
  async matchPromptToMedia(prompt, mediaFiles) {
    const promptAnalysis = this.analyzePrompt(prompt);
    
    const matches = mediaFiles.map(mediaFile => {
      const relevanceScore = this.calculateRelevanceScore(promptAnalysis, mediaFile);
      const narrativeRole = this.assignNarrativeRole(mediaFile, promptAnalysis, relevanceScore);
      
      return {
        mediaFile,
        relevanceScore,
        narrativeRole,
        suggestedOrder: this.calculateSuggestedOrder(narrativeRole, relevanceScore),
        confidence: relevanceScore * promptAnalysis.confidence
      };
    });

    // Sort by relevance score (highest first)
    matches.sort((a, b) => b.relevanceScore - a.relevanceScore);

    // Group by narrative roles for story structure
    const storyStructure = this.createStoryStructure(matches, promptAnalysis);

    return {
      promptAnalysis,
      matches,
      storyStructure,
      totalRelevance: matches.reduce((sum, match) => sum + match.relevanceScore, 0) / matches.length,
      recommendedClips: matches.filter(match => match.relevanceScore > 0.5)
    };
  }

  // Calculate suggested order for clips
  calculateSuggestedOrder(narrativeRole, relevanceScore) {
    const roleOrder = {
      'introduction': 1,
      'establishing': 2,
      'development': 3,
      'climax': 4,
      'resolution': 5,
      'transition': 6
    };

    return roleOrder[narrativeRole] || 3;
  }

  // Create story structure from matched clips
  createStoryStructure(matches, promptAnalysis) {
    const structure = {
      introduction: [],
      establishing: [],
      development: [],
      climax: [],
      resolution: [],
      transition: []
    };

    // Group clips by narrative role
    matches.forEach(match => {
      if (structure[match.narrativeRole]) {
        structure[match.narrativeRole].push(match);
      }
    });

    // Sort each group by relevance score
    Object.keys(structure).forEach(role => {
      structure[role].sort((a, b) => b.relevanceScore - a.relevanceScore);
    });

    return structure;
  }

  // Generate story suggestions based on matched content
  generateStorySuggestions(matches, promptAnalysis) {
    const suggestions = [];

    // High relevance clips
    const highRelevance = matches.filter(match => match.relevanceScore > 0.7);
    if (highRelevance.length > 0) {
      suggestions.push(`Use ${highRelevance.length} high-relevance clips for maximum impact`);
    }

    // Theme-based suggestions
    if (promptAnalysis.themes.includes('technology')) {
      suggestions.push('Focus on technological innovation and digital transformation');
    }
    if (promptAnalysis.themes.includes('travel')) {
      suggestions.push('Emphasize journey and discovery elements');
    }
    if (promptAnalysis.themes.includes('urban')) {
      suggestions.push('Highlight city life and urban dynamics');
    }

    // Narrative structure suggestions
    const hasEstablishing = matches.some(match => match.narrativeRole === 'establishing');
    const hasClimax = matches.some(match => match.narrativeRole === 'climax');
    
    if (!hasEstablishing) {
      suggestions.push('Consider adding establishing shots for context');
    }
    if (!hasClimax) {
      suggestions.push('Include dramatic moments for emotional impact');
    }

    return suggestions;
  }

  // Advanced matching with semantic similarity
  async advancedMatching(prompt, mediaFiles) {
    const basicMatch = await this.matchPromptToMedia(prompt, mediaFiles);
    
    // Enhance with semantic analysis
    const enhancedMatches = basicMatch.matches.map(match => {
      // Add semantic similarity score
      const semanticScore = this.calculateSemanticSimilarity(prompt, match.mediaFile);
      const enhancedScore = (match.relevanceScore + semanticScore) / 2;
      
      return {
        ...match,
        relevanceScore: enhancedScore,
        semanticScore
      };
    });

    return {
      ...basicMatch,
      matches: enhancedMatches.sort((a, b) => b.relevanceScore - a.relevanceScore)
    };
  }

  // Calculate semantic similarity (simplified)
  calculateSemanticSimilarity(prompt, mediaFile) {
    const promptWords = new Set(tokenizer.tokenize(prompt.toLowerCase()));
    const mediaWords = new Set([
      ...(mediaFile.tags || []),
      ...tokenizer.tokenize(mediaFile.name || ''),
      ...tokenizer.tokenize(mediaFile.transcription || '')
    ]);

    const intersection = new Set([...promptWords].filter(x => mediaWords.has(x)));
    const union = new Set([...promptWords, ...mediaWords]);

    return intersection.size / union.size;
  }
}

module.exports = StoryMatcher; 