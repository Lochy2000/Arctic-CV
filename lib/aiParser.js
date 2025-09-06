/**
 * AI-Powered CV Parser Module
 * Uses OpenRouter API to dynamically extract structured data from CVs
 */

class AIParser {
  constructor(apiKey) {
    this.apiKey = apiKey;
    this.baseURL = 'https://openrouter.ai/api/v1/chat/completions';
    
    // Model configuration for different tasks - using only verified working models
    this.models = {
      parser: 'mistralai/mistral-7b-instruct:free',
      writer: 'mistralai/mistral-7b-instruct:free',
      reviewer: 'mistralai/mistral-7b-instruct:free',
      analyzer: 'mistralai/mistral-7b-instruct:free'
    };
    
    // Fallback models if primary fails
    this.fallbackModels = [
      'mistralai/mistral-7b-instruct:free'
    ];
  }

  /**
   * Parse CV text using AI to extract structured data
   */
  async parseCV(cvText) {
    const prompt = this.createParsingPrompt(cvText);
    
    try {
      const response = await this.callOpenRouter(prompt, this.models.parser);
      return this.parseAIResponse(response);
    } catch (error) {
      console.error('Primary parsing failed, trying fallback:', error);
      
      // Try fallback models
      for (const model of this.fallbackModels) {
        try {
          const response = await this.callOpenRouter(prompt, model);
          return this.parseAIResponse(response);
        } catch (fallbackError) {
          console.error(`Fallback model ${model} failed:`, fallbackError);
        }
      }
      
      // If all AI parsing fails, return basic extraction
      return this.basicFallbackParsing(cvText);
    }
  }

  /**
   * Create a comprehensive parsing prompt for AI
   */
  createParsingPrompt(cvText) {
    return `You are a CV parsing expert. Extract structured information from this CV text and return ONLY valid JSON with this exact structure:

{
  "personal": {
    "name": "Full name from CV",
    "title": "Professional title or role",
    "email": "Email address",
    "phone": "Phone number", 
    "location": "City, Country or location",
    "linkedin": "LinkedIn profile URL",
    "website": "Personal website URL",
    "github": "GitHub profile URL"
  },
  "summary": "Professional summary or objective paragraph",
  "experience": [
    {
      "title": "Job title",
      "company": "Company name",
      "dates": "Employment dates (e.g. Jan 2020 - Present)",
      "bullets": ["Achievement 1", "Achievement 2", "Achievement 3"]
    }
  ],
  "education": [
    {
      "degree": "Degree name and field",
      "school": "University or institution name", 
      "dates": "Education dates",
      "details": "Additional details like GPA, honors"
    }
  ],
  "skills": {
    "technical": ["Programming languages", "frameworks", "technologies"],
    "tools": ["Software tools", "platforms", "systems"],
    "soft": ["Communication", "leadership", "problem-solving"]
  },
  "projects": [
    {
      "name": "Project name",
      "tech": "Technologies used",
      "description": "Brief project description"
    }
  ],
  "certifications": ["Certification 1", "Certification 2"],
  "languages": [
    {
      "name": "Language name",
      "level": "Proficiency level"
    }
  ],
  "achievements": ["Award 1", "Award 2"]
}

Instructions:
- Extract ALL available information from the CV
- Use empty strings "" for missing single values
- Use empty arrays [] for missing lists
- Be adaptive to different CV formats and layouts
- Include ALL work experience entries
- Extract ALL skills mentioned
- Parse dates in consistent format
- Return ONLY the JSON object, no markdown formatting, no code blocks, no explanatory text

CV Text:
${cvText}`;
  }

  /**
   * Improve CV data using AI
   */
  async improveCV(cvData, userRequirements = '', jobDescription = '') {
    const prompt = this.createImprovementPrompt(cvData, userRequirements, jobDescription);
    
    try {
      const response = await this.callOpenRouter(prompt, this.models.writer);
      return this.parseAIResponse(response);
    } catch (error) {
      console.error('CV improvement failed:', error);
      return cvData; // Return original data if improvement fails
    }
  }

  /**
   * Create improvement prompt for AI
   */
  createImprovementPrompt(cvData, userRequirements, jobDescription) {
    return `You are a professional CV writer. Improve this CV data and return enhanced JSON in the same structure.

Current CV Data:
${JSON.stringify(cvData, null, 2)}

User Requirements:
${userRequirements || 'General CV improvement'}

${jobDescription ? `Job Description to tailor for:\n${jobDescription}` : ''}

Instructions:
- Enhance professional summary to be more compelling
- Improve experience bullet points with metrics and impact
- Optimize skills for relevance ${jobDescription ? 'to the job description' : ''}
- Ensure all content is ATS-friendly
- Keep the same JSON structure
- Make improvements specific and quantifiable
- Return ONLY the improved JSON object

Improved CV Data:`;
  }

  /**
   * Generate feedback using AI
   */
  async generateFeedback(cvData, jobDescription = '') {
    const prompt = `Analyze this CV and provide constructive feedback:

CV Data:
${JSON.stringify(cvData, null, 2)}

${jobDescription ? `Job Description:\n${jobDescription}` : ''}

Provide 6-10 specific, actionable bullet points for improvement. Focus on:
- Missing information or gaps
- Ways to strengthen weak sections
- ATS optimization suggestions
- Quantifiable achievements that could be added
- Skills alignment ${jobDescription ? 'with the job requirements' : ''}

Format as:
**SUMMARY FEEDBACK**
* Improvement point 1
* Improvement point 2
* etc.`;

    try {
      return await this.callOpenRouter(prompt, this.models.reviewer);
    } catch (error) {
      console.error('Feedback generation failed:', error);
      return 'Unable to generate feedback. Please try again.';
    }
  }

  /**
   * Call OpenRouter API
   */
  async callOpenRouter(prompt, model) {
    const requestBody = {
      model: model,
      messages: [
        {
          role: 'user',
          content: prompt
        }
      ],
      temperature: 0.1, // Low temperature for consistent structured output
      max_tokens: 4000
    };

    const response = await fetch(this.baseURL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': window.location.origin,
        'X-Title': 'Arctic CV'
      },
      body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`OpenRouter API error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    
    if (data.error) {
      throw new Error(`OpenRouter error: ${data.error.message || data.error}`);
    }

    return data.choices?.[0]?.message?.content || '';
  }

  /**
   * Parse AI response and extract JSON
   */
  parseAIResponse(response) {
    try {
      // Handle empty or null responses
      if (!response || response.trim() === '') {
        console.warn('Received empty response from AI');
        return this.getDefaultCVStructure();
      }
      
      // Remove markdown code blocks if present
      let cleanedResponse = response;
      const codeBlockMatch = response.match(/```(?:json)?\s*([\s\S]*?)```/);
      if (codeBlockMatch) {
        cleanedResponse = codeBlockMatch[1].trim();
      }
      
      // Try to find JSON in the response
      const jsonMatch = cleanedResponse.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsedData = JSON.parse(jsonMatch[0]);
        return this.validateAndCleanData(parsedData);
      }
      
      // If no JSON found, try to parse the entire response
      const finalResponse = cleanedResponse.trim();
      if (finalResponse.startsWith('{') && finalResponse.endsWith('}')) {
        const parsedData = JSON.parse(finalResponse);
        return this.validateAndCleanData(parsedData);
      }
      
      throw new Error('No valid JSON found in AI response');
    } catch (error) {
      console.error('Failed to parse AI response:', error);
      console.error('Response was:', response);
      // Return default structure if parsing fails
      return this.getDefaultCVStructure();
    }
  }

  /**
   * Validate and clean the parsed data
   */
  validateAndCleanData(data) {
    // Ensure all required fields exist with correct types
    const cleanData = {
      personal: {
        name: data.personal?.name || '',
        title: data.personal?.title || '',
        email: data.personal?.email || '',
        phone: data.personal?.phone || '',
        location: data.personal?.location || '',
        linkedin: data.personal?.linkedin || '',
        website: data.personal?.website || '',
        github: data.personal?.github || ''
      },
      summary: data.summary || '',
      experience: Array.isArray(data.experience) ? data.experience.map(exp => ({
        title: exp.title || '',
        company: exp.company || '',
        dates: exp.dates || '',
        bullets: Array.isArray(exp.bullets) ? exp.bullets : []
      })) : [],
      education: Array.isArray(data.education) ? data.education.map(edu => ({
        degree: edu.degree || '',
        school: edu.school || '',
        dates: edu.dates || '',
        details: edu.details || ''
      })) : [],
      skills: {
        technical: Array.isArray(data.skills?.technical) ? data.skills.technical : [],
        tools: Array.isArray(data.skills?.tools) ? data.skills.tools : [],
        soft: Array.isArray(data.skills?.soft) ? data.skills.soft : []
      },
      projects: Array.isArray(data.projects) ? data.projects.map(proj => ({
        name: proj.name || '',
        tech: proj.tech || '',
        description: proj.description || ''
      })) : [],
      certifications: Array.isArray(data.certifications) ? data.certifications : [],
      languages: Array.isArray(data.languages) ? data.languages.map(lang => ({
        name: lang.name || lang,
        level: lang.level || ''
      })) : [],
      achievements: Array.isArray(data.achievements) ? data.achievements : []
    };

    return cleanData;
  }

  /**
   * Basic fallback parsing if AI fails
   */
  basicFallbackParsing(cvText) {
    console.log('Using basic fallback parsing');
    
    // Simple email extraction
    const emailMatch = cvText.match(/([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9_-]+)/);
    
    // Simple name extraction (first line that looks like a name)
    const lines = cvText.split('\n').filter(line => line.trim());
    let name = '';
    for (const line of lines.slice(0, 5)) {
      const trimmed = line.trim();
      if (trimmed.length > 5 && trimmed.length < 50 && 
          /^[A-Za-zÀ-ÿ'''\-\s]+$/.test(trimmed) &&
          !trimmed.includes('@') && !trimmed.includes('http')) {
        name = trimmed;
        break;
      }
    }

    return {
      personal: {
        name: name || 'Name not found',
        title: '',
        email: emailMatch ? emailMatch[0] : '',
        phone: '',
        location: '',
        linkedin: '',
        website: '',
        github: ''
      },
      summary: '',
      experience: [],
      education: [],
      skills: { technical: [], tools: [], soft: [] },
      projects: [],
      certifications: [],
      languages: [],
      achievements: []
    };
  }

  /**
   * Analyze CV quality and provide detailed feedback
   */
  async analyzeCV(cvData) {
    const prompt = `You are an expert CV reviewer. Analyze this CV data and provide a detailed quality assessment.

CV Data:
${JSON.stringify(cvData, null, 2)}

Provide a structured analysis including:
1. Overall Score (0-100)
2. Section Scores:
   - Summary: score and feedback
   - Experience: score and feedback
   - Skills: score and feedback
   - Education: score and feedback
3. ATS Compatibility Score
4. Top 3 Strengths
5. Top 3 Areas for Improvement
6. Missing Critical Information

Return your analysis as clean, well-formatted text (not JSON).`;

    try {
      const response = await this.callOpenRouter(prompt, this.models.analyzer);
      return response;
    } catch (error) {
      console.error('CV analysis failed:', error);
      throw error;
    }
  }

  /**
   * Tailor CV for specific job description
   */
  async tailorCV(cvData, jobDescription) {
    const prompt = `You are an expert CV writer. Tailor this CV for the specific job description provided.

Current CV Data:
${JSON.stringify(cvData, null, 2)}

Target Job Description:
${jobDescription}

Return a JSON object with the same structure as the input CV but with:
1. Summary rewritten to match the job
2. Experience bullets rewritten to highlight relevant achievements
3. Skills reorganized to prioritize job-relevant skills
4. Any other optimizations for this specific role

Return ONLY the JSON object, no explanatory text.`;

    try {
      const response = await this.callOpenRouter(prompt, this.models.writer);
      return this.parseAIResponse(response);
    } catch (error) {
      console.error('CV tailoring failed:', error);
      throw error;
    }
  }

  /**
   * Test API connection
   */
  async testConnection() {
    try {
      const response = await this.callOpenRouter('Return only this exact text: {"status":"ok"}', this.models.parser);
      return { success: true, response };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }
}

// Export for use in main.js
window.AIParser = AIParser;