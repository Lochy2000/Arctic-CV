/**
 * CV Parser Module
 * Extracts structured data from raw CV text
 */

class CVParser {
  constructor() {
    this.patterns = {
      email: /([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9_-]+)/gi,
      phone: /(\+?\d{1,4}[\s.-]?\(?\d{1,4}\)?[\s.-]?\d{1,4}[\s.-]?\d{1,9})/g,
      linkedin: /linkedin\.com\/in\/[\w-]+/gi,
      github: /github\.com\/[\w-]+/gi,
      website: /(?:https?:\/\/)?(?:www\.)?[\w-]+\.[\w]{2,}/gi,
      dates: /(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{4}(?:\s*[-–]\s*(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{4}|Present)?|\d{4}\s*[-–]\s*(?:\d{4}|Present)/gi,
      bulletPoints: /^\s*[•·▪▸⦿⦾◦∙‣⁃\-\*]\s+(.+)$/gm,
      // More flexible section headers
      sectionHeaders: /^(EXPERIENCE|WORK\s*EXPERIENCE|PROFESSIONAL\s*EXPERIENCE|EMPLOYMENT|EDUCATION|ACADEMIC\s*BACKGROUND|SKILLS|TECHNICAL\s*SKILLS|CORE\s*COMPETENCIES|PROJECTS|KEY\s*PROJECTS|CERTIFICATIONS?|ACHIEVEMENTS?|ACCOMPLISHMENTS?|AWARDS?|LANGUAGES?|SUMMARY|PROFESSIONAL\s*SUMMARY|OBJECTIVE|PROFILE|ABOUT\s*ME|REFERENCES?)[\s:]*$/gmi
    };
  }

  parse(cvText) {
    if (!cvText || typeof cvText !== 'string') {
      return this.getEmptyStructure();
    }

    // Pre-process text to handle common PDF extraction issues
    cvText = this.preprocessText(cvText);
    
    const sections = this.extractSections(cvText);
    const contact = this.extractContactInfo(cvText);
    
    return {
      personal: {
        name: this.extractName(cvText),
        title: this.extractTitle(cvText),
        email: contact.email,
        phone: contact.phone,
        location: this.extractLocation(cvText),
        linkedin: contact.linkedin,
        website: contact.website,
        github: contact.github
      },
      summary: this.extractSummary(sections),
      experience: this.extractExperience(sections),
      education: this.extractEducation(sections),
      skills: this.extractSkills(sections),
      projects: this.extractProjects(sections),
      certifications: this.extractCertifications(sections),
      languages: this.extractLanguages(sections),
      achievements: this.extractAchievements(sections)
    };
  }

  preprocessText(text) {
    // Fix common PDF extraction issues
    return text
      .replace(/\u00A0/g, ' ') // Replace non-breaking spaces
      .replace(/\t+/g, ' ') // Replace tabs with spaces
      .replace(/\s{3,}/g, '  ') // Reduce multiple spaces
      .replace(/\n{3,}/g, '\n\n') // Reduce multiple newlines
      .trim();
  }

  getEmptyStructure() {
    return {
      personal: {
        name: '',
        title: '',
        email: '',
        phone: '',
        location: '',
        linkedin: '',
        website: '',
        github: ''
      },
      summary: '',
      experience: [],
      education: [],
      skills: {
        technical: [],
        tools: [],
        soft: []
      },
      projects: [],
      certifications: [],
      languages: [],
      achievements: []
    };
  }

  extractSections(text) {
    const sections = {};
    const lines = text.split('\n');
    let currentSection = 'header';
    let sectionContent = [];

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const trimmedLine = line.trim();
      
      // Check if this line is a section header
      let isHeader = false;
      let headerName = '';
      
      // First check exact pattern match
      const headerMatch = trimmedLine.match(this.patterns.sectionHeaders);
      if (headerMatch) {
        isHeader = true;
        headerName = headerMatch[1];
      } else if (trimmedLine.length < 30 && trimmedLine.length > 0) {
        // Check for common section keywords even without perfect match
        const commonSections = [
          'experience', 'work', 'employment', 'education', 'skills', 
          'projects', 'certifications', 'achievements', 'awards', 
          'languages', 'summary', 'profile', 'objective', 'references'
        ];
        
        const lowerLine = trimmedLine.toLowerCase();
        for (const section of commonSections) {
          if (lowerLine.includes(section) && !lowerLine.match(/[.,:;]/)) {
            isHeader = true;
            headerName = trimmedLine;
            break;
          }
        }
      }
      
      if (isHeader) {
        // Save previous section
        if (sectionContent.length > 0) {
          sections[currentSection] = sectionContent.join('\n').trim();
        }
        currentSection = headerName.toLowerCase().replace(/[^\w\s]/g, '').replace(/\s+/g, '_');
        sectionContent = [];
      } else {
        sectionContent.push(line);
      }
    }
    
    // Don't forget the last section
    if (sectionContent.length > 0) {
      sections[currentSection] = sectionContent.join('\n').trim();
    }

    return sections;
  }

  extractName(text) {
    const lines = text.split('\n').filter(line => line.trim());
    
    // Look for name in first few lines
    for (let i = 0; i < Math.min(10, lines.length); i++) {
      const line = lines[i].trim();
      
      // Skip if line contains email, phone, or URLs
      if (this.patterns.email.test(line) || 
          this.patterns.phone.test(line) || 
          this.patterns.website.test(line)) {
        continue;
      }
      
      // Name patterns - more flexible
      // Allow names with apostrophes, hyphens, and accented characters
      if (/^[A-Za-zÀ-ÿ'''\-]+(?:\s+[A-Za-zÀ-ÿ'''\-]+){1,4}$/.test(line) && 
          line.length >= 5 && 
          line.length < 60 &&
          !line.toLowerCase().includes('curriculum') &&
          !line.toLowerCase().includes('vitae') &&
          !line.toLowerCase().includes('resume')) {
        
        // Additional check: names usually have at least one capital letter
        if (/[A-Z]/.test(line)) {
          return line;
        }
      }
    }
    
    return '[Your Name]';
  }

  extractTitle(text) {
    const lines = text.split('\n').filter(line => line.trim());
    const nameIndex = lines.findIndex(line => line.trim() === this.extractName(text));
    
    // Look for title near the name
    for (let i = Math.max(0, nameIndex); i < Math.min(nameIndex + 10, lines.length); i++) {
      const line = lines[i].trim();
      
      // Skip the name line itself
      if (i === nameIndex) continue;
      
      // Skip if contains contact info
      if (this.patterns.email.test(line) || 
          this.patterns.phone.test(line) || 
          line.includes('linkedin.com')) {
        continue;
      }
      
      // Professional title keywords - expanded list
      const titleKeywords = [
        'Developer', 'Engineer', 'Manager', 'Designer', 'Analyst', 
        'Consultant', 'Specialist', 'Lead', 'Senior', 'Junior', 
        'Full Stack', 'Frontend', 'Backend', 'Data', 'Product', 
        'Project', 'Software', 'Web', 'Mobile', 'DevOps', 'Cloud',
        'Architect', 'Administrator', 'Coordinator', 'Director',
        'Professional', 'Expert', 'Scientist', 'Researcher',
        'Technical', 'Business', 'Marketing', 'Sales', 'Finance',
        'Operations', 'Human Resources', 'HR', 'IT', 'QA', 'UX', 'UI'
      ];
      
      const lowerLine = line.toLowerCase();
      for (const keyword of titleKeywords) {
        if (lowerLine.includes(keyword.toLowerCase()) && 
            line.length < 100 && 
            !line.match(/[.,:;]$/)) {
          return line;
        }
      }
    }
    
    return '[Your Professional Title]';
  }

  extractContactInfo(text) {
    const emailMatch = text.match(this.patterns.email);
    const phoneMatch = text.match(this.patterns.phone);
    const linkedinMatch = text.match(this.patterns.linkedin);
    const githubMatch = text.match(this.patterns.github);
    const websiteMatch = text.match(this.patterns.website);

    return {
      email: emailMatch ? emailMatch[0] : '',
      phone: phoneMatch ? this.cleanPhone(phoneMatch[0]) : '',
      linkedin: linkedinMatch ? linkedinMatch[0] : '',
      github: githubMatch ? githubMatch[0] : '',
      website: websiteMatch && !linkedinMatch && !githubMatch ? websiteMatch[0] : ''
    };
  }

  cleanPhone(phone) {
    // Clean up phone number formatting
    return phone.trim().replace(/\s+/g, ' ');
  }

  extractLocation(text) {
    // Location patterns - more flexible
    const locationPatterns = [
      /(?:Location|Based in|Located in|Address)[\s:]*([^\n,]+(?:,\s*[^\n]+)?)/i,
      /([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*),\s*([A-Z]{2})\s+\d{5}/,
      /([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*),\s*([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)/,
      /([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)\s*[,|]\s*([A-Z]{2,})/
    ];

    for (const pattern of locationPatterns) {
      const match = text.match(pattern);
      if (match) {
        const location = match[1] + (match[2] ? ', ' + match[2] : '');
        // Validate it's likely a location
        if (location.length < 50 && !location.includes('@')) {
          return location;
        }
      }
    }
    
    return '';
  }

  extractSummary(sections) {
    // Look for summary in various section names
    const summaryKeys = ['summary', 'professional_summary', 'objective', 'profile', 'about_me', 'about'];
    
    for (const key of summaryKeys) {
      if (sections[key]) {
        return sections[key].trim();
      }
    }
    
    // Sometimes summary is in the header section after contact info
    if (sections.header) {
      const headerLines = sections.header.split('\n');
      let summaryStart = -1;
      
      for (let i = 0; i < headerLines.length; i++) {
        const line = headerLines[i].trim();
        // Skip contact info lines
        if (this.patterns.email.test(line) || 
            this.patterns.phone.test(line) || 
            line.includes('linkedin.com') ||
            line.length < 20) {
          continue;
        }
        
        // Likely start of summary
        if (line.length > 50 && line.match(/[.!?]$/)) {
          summaryStart = i;
          break;
        }
      }
      
      if (summaryStart >= 0) {
        return headerLines.slice(summaryStart).join(' ').trim();
      }
    }
    
    return '';
  }

  extractExperience(sections) {
    const experiences = [];
    const expKeys = ['experience', 'work_experience', 'professional_experience', 'employment', 'work'];
    
    let expSection = '';
    for (const key of expKeys) {
      if (sections[key]) {
        expSection = sections[key];
        break;
      }
    }
    
    if (!expSection) return experiences;

    // Split into individual job entries
    const lines = expSection.split('\n');
    let currentJob = null;
    let bullets = [];

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      // Check if this looks like a job title/company line
      const hasDate = this.patterns.dates.test(line);
      const nextLineHasDate = i + 1 < lines.length && this.patterns.dates.test(lines[i + 1]);
      const isBullet = this.patterns.bulletPoints.test(line);
      
      // New job entry detection
      if (!isBullet && (hasDate || nextLineHasDate || 
          (line.length < 100 && i > 0 && lines[i-1].trim() === ''))) {
        
        // Save previous job if exists
        if (currentJob) {
          currentJob.bullets = bullets;
          experiences.push(currentJob);
          bullets = [];
        }
        
        // Extract job details
        const dateMatch = line.match(this.patterns.dates);
        let title = line;
        let company = '';
        let dates = dateMatch ? dateMatch[0] : '';
        
        // Remove date from title if on same line
        if (dateMatch) {
          title = line.replace(dateMatch[0], '').trim();
        }
        
        // Check next line for company or date
        if (i + 1 < lines.length) {
          const nextLine = lines[i + 1].trim();
          if (this.patterns.dates.test(nextLine) && !dates) {
            dates = nextLine.match(this.patterns.dates)[0];
            i++; // Skip next line
          } else if (!this.patterns.bulletPoints.test(nextLine) && nextLine.length < 100) {
            company = nextLine;
            i++; // Skip next line
          }
        }
        
        // Try to separate title and company if on same line
        if (!company && title.includes(' at ')) {
          [title, company] = title.split(' at ');
        } else if (!company && title.includes(' - ')) {
          [title, company] = title.split(' - ');
        } else if (!company && title.includes(', ')) {
          [title, company] = title.split(', ');
        }
        
        currentJob = {
          title: title.trim(),
          company: company.trim(),
          dates: dates.trim(),
          bullets: []
        };
      } 
      // Bullet point
      else if (isBullet && currentJob) {
        const bulletText = line.replace(this.patterns.bulletPoints, '$1').trim();
        if (bulletText) {
          bullets.push(bulletText);
        }
      }
      // Continuation of previous bullet
      else if (currentJob && bullets.length > 0 && !line.match(/^[A-Z]/) && line.length > 20) {
        bullets[bullets.length - 1] += ' ' + line;
      }
    }
    
    // Don't forget the last job
    if (currentJob) {
      currentJob.bullets = bullets;
      experiences.push(currentJob);
    }
    
    return experiences;
  }

  extractEducation(sections) {
    const education = [];
    const eduKeys = ['education', 'academic_background', 'academic', 'qualifications'];
    
    let eduSection = '';
    for (const key of eduKeys) {
      if (sections[key]) {
        eduSection = sections[key];
        break;
      }
    }
    
    if (!eduSection) return education;

    const lines = eduSection.split('\n');
    let currentEdu = null;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      const dateMatch = line.match(this.patterns.dates);
      
      // Check if this is a new education entry
      if ((dateMatch || (i + 1 < lines.length && this.patterns.dates.test(lines[i + 1]))) && 
          !line.startsWith('•')) {
        
        // Save previous education if exists
        if (currentEdu) {
          education.push(currentEdu);
        }
        
        let degree = line;
        let school = '';
        let dates = dateMatch ? dateMatch[0] : '';
        
        // Remove date from degree if on same line
        if (dateMatch) {
          degree = line.replace(dateMatch[0], '').trim();
        }
        
        // Check next lines for school or dates
        if (i + 1 < lines.length) {
          const nextLine = lines[i + 1].trim();
          if (this.patterns.dates.test(nextLine) && !dates) {
            dates = nextLine.match(this.patterns.dates)[0];
            i++;
          } else if (nextLine.length > 5 && !nextLine.startsWith('•')) {
            school = nextLine;
            i++;
            
            // Check for date on the line after school
            if (i + 1 < lines.length && this.patterns.dates.test(lines[i + 1])) {
              dates = lines[i + 1].match(this.patterns.dates)[0];
              i++;
            }
          }
        }
        
        currentEdu = {
          degree: degree.replace(/[,\-–]$/, '').trim(),
          school: school.replace(/[,\-–]$/, '').trim(),
          dates: dates.trim(),
          details: ''
        };
      }
      // Additional details for current education
      else if (currentEdu && (line.startsWith('•') || line.startsWith('-'))) {
        currentEdu.details += (currentEdu.details ? ' ' : '') + line.replace(/^[•\-]\s*/, '');
      }
    }
    
    // Don't forget the last education
    if (currentEdu) {
      education.push(currentEdu);
    }
    
    return education;
  }

  extractSkills(sections) {
    const skills = {
      technical: [],
      tools: [],
      soft: []
    };
    
    const skillKeys = ['skills', 'technical_skills', 'core_competencies', 'competencies', 'expertise'];
    
    let skillSection = '';
    for (const key of skillKeys) {
      if (sections[key]) {
        skillSection = sections[key];
        break;
      }
    }
    
    if (!skillSection) return skills;

    const lines = skillSection.split('\n');
    let currentCategory = 'technical';
    
    for (const line of lines) {
      const trimmedLine = line.trim();
      if (!trimmedLine) continue;
      
      // Check for category headers
      const lowerLine = trimmedLine.toLowerCase();
      if (lowerLine.includes('technical') || lowerLine.includes('programming') || 
          lowerLine.includes('languages') || lowerLine.includes('frameworks')) {
        currentCategory = 'technical';
      } else if (lowerLine.includes('tools') || lowerLine.includes('technologies') || 
                 lowerLine.includes('software') || lowerLine.includes('platforms')) {
        currentCategory = 'tools';
      } else if (lowerLine.includes('soft') || lowerLine.includes('interpersonal') || 
                 lowerLine.includes('leadership') || lowerLine.includes('communication')) {
        currentCategory = 'soft';
      }
      
      // Extract skills from the line
      let skillLine = trimmedLine;
      
      // Remove category prefix if present
      skillLine = skillLine.replace(/^[^:]+:\s*/, '');
      
      // Split by various delimiters
      const skillsList = skillLine
        .split(/[,;|•·▪▸⦿⦾◦∙‣⁃\/]/)
        .map(s => s.trim())
        .filter(s => s && s.length > 1 && s.length < 50 && !s.toLowerCase().includes('skills'));
      
      skills[currentCategory].push(...skillsList);
    }
    
    // Remove duplicates and clean up
    Object.keys(skills).forEach(key => {
      skills[key] = [...new Set(skills[key])].filter(skill => {
        // Filter out category names that might have slipped in
        const lower = skill.toLowerCase();
        return !lower.includes('technical') && 
               !lower.includes('tools') && 
               !lower.includes('soft') &&
               !lower.includes('skills') &&
               skill.length > 2;
      });
    });
    
    return skills;
  }

  extractProjects(sections) {
    const projects = [];
    const projKeys = ['projects', 'key_projects', 'project_experience', 'portfolio'];
    
    let projSection = '';
    for (const key of projKeys) {
      if (sections[key]) {
        projSection = sections[key];
        break;
      }
    }
    
    if (!projSection) return projects;

    const lines = projSection.split('\n');
    let currentProject = null;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      // Check if this is a new project (usually starts with project name)
      if (!line.startsWith('•') && !line.startsWith('-') && 
          line.length < 100 && (i === 0 || lines[i-1].trim() === '')) {
        
        // Save previous project if exists
        if (currentProject) {
          projects.push(currentProject);
        }
        
        currentProject = {
          name: line,
          tech: '',
          description: ''
        };
      }
      // Project details
      else if (currentProject) {
        const techMatch = line.match(/(?:Technologies?|Tech Stack|Built with|Using|Stack)[\s:]*(.+)/i);
        if (techMatch) {
          currentProject.tech = techMatch[1].trim();
        } else {
          currentProject.description += (currentProject.description ? ' ' : '') + 
                                       line.replace(/^[•\-]\s*/, '');
        }
      }
    }
    
    // Don't forget the last project
    if (currentProject) {
      projects.push(currentProject);
    }
    
    return projects;
  }

  extractCertifications(sections) {
    const certKeys = ['certifications', 'certification', 'certificates', 'licenses'];
    
    for (const key of certKeys) {
      if (sections[key]) {
        return sections[key]
          .split('\n')
          .map(line => line.trim())
          .filter(line => line && line.length > 3)
          .map(line => line.replace(/^[•·▪▸⦿⦾◦∙‣⁃\-]\s*/, ''));
      }
    }
    
    return [];
  }

  extractLanguages(sections) {
    const languages = [];
    const langKeys = ['languages', 'language'];
    
    for (const key of langKeys) {
      if (sections[key]) {
        const lines = sections[key].split('\n');
        
        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) continue;
          
          // Look for language with proficiency level
          const match = trimmed.match(/([A-Za-z]+(?:\s+[A-Za-z]+)*)[\s\-–:]*([A-Za-z]+(?:\s+[A-Za-z]+)*)?/);
          if (match) {
            const name = match[1].trim();
            const level = match[2] ? match[2].trim() : '';
            
            // Check if level is actually a proficiency level
            const proficiencyWords = ['native', 'fluent', 'advanced', 'intermediate', 'basic', 'beginner', 'professional', 'working', 'elementary'];
            if (level && proficiencyWords.some(p => level.toLowerCase().includes(p))) {
              languages.push({ name, level });
            } else {
              languages.push({ name: trimmed.replace(/^[•·▪▸⦿⦾◦∙‣⁃\-]\s*/, ''), level: '' });
            }
          }
        }
        
        break;
      }
    }
    
    return languages;
  }

  extractAchievements(sections) {
    const achieveKeys = ['achievements', 'accomplishments', 'awards', 'honors', 'recognition'];
    
    for (const key of achieveKeys) {
      if (sections[key]) {
        return sections[key]
          .split('\n')
          .map(line => line.trim())
          .filter(line => line && line.length > 3)
          .map(line => line.replace(/^[•·▪▸⦿⦾◦∙‣⁃\-]\s*/, ''));
      }
    }
    
    return [];
  }
}

// Export for use in main.js
window.CVParser = CVParser;