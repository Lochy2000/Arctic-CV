/**
 * Template Engine Module
 * Fills CV templates with structured data
 */

class TemplateEngine {
  constructor() {
    this.templates = {
      'modern': 'cv-template-1.html',
      'classic': 'cv-template-2.html', 
      'minimal': 'cv-template-3.html',
      'professional': 'cv-template-4.html',
      'creative': 'cv-template-5.html'
    };
  }

  async loadTemplate(templateName) {
    const templateFile = this.templates[templateName] || this.templates.modern;
    const templatePath = `cv-templates/${templateFile}`;
    
    try {
      const response = await fetch(templatePath);
      if (!response.ok) throw new Error('Template not found');
      return await response.text();
    } catch (error) {
      console.error('Error loading template:', error);
      // Return a basic template as fallback
      return this.getBasicTemplate();
    }
  }

  fillTemplate(templateHTML, cvData) {
    // Ensure cvData has all required properties
    const safeData = {
      personal: cvData.personal || {},
      summary: cvData.summary || '',
      experience: cvData.experience || [],
      education: cvData.education || [],
      skills: cvData.skills || { technical: [], tools: [], soft: [] },
      projects: cvData.projects || [],
      certifications: cvData.certifications || [],
      languages: cvData.languages || []
    };

    // Create a working copy
    let filledHTML = templateHTML;

    // Replace personal information
    filledHTML = this.replacePersonalInfo(filledHTML, safeData.personal);
    
    // Replace summary
    filledHTML = this.replaceSummary(filledHTML, safeData.summary);
    
    // Replace experience
    filledHTML = this.replaceExperience(filledHTML, safeData.experience);
    
    // Replace education
    filledHTML = this.replaceEducation(filledHTML, safeData.education);
    
    // Replace skills
    filledHTML = this.replaceSkills(filledHTML, safeData.skills);
    
    // Replace projects
    filledHTML = this.replaceProjects(filledHTML, safeData.projects);
    
    // Replace certifications
    filledHTML = this.replaceCertifications(filledHTML, safeData.certifications);
    
    // Replace languages
    filledHTML = this.replaceLanguages(filledHTML, safeData.languages);

    // Clean up any remaining placeholders
    filledHTML = this.cleanupPlaceholders(filledHTML);

    return filledHTML;
  }

  replacePersonalInfo(html, personal) {
    // Replace name
    html = html.replace(/\[Your Name\]/gi, personal.name || 'Your Name');
    
    // Replace title
    html = html.replace(/\[Your Professional Title\]/gi, personal.title || 'Professional Title');
    
    // Replace contact info
    html = html.replace(/\[email@example\.com\]/gi, personal.email || 'email@example.com');
    html = html.replace(/\[.*?@example\.com\]/gi, personal.email || 'email@example.com');
    html = html.replace(/\[\+1 234-567-8900\]/gi, personal.phone || '+1 234-567-8900');
    html = html.replace(/\[City, Country\]/gi, personal.location || 'City, Country');
    
    // Replace links
    if (personal.linkedin) {
      html = html.replace(/\[linkedin\.com\/in\/profile\]/gi, personal.linkedin);
    }
    if (personal.website) {
      html = html.replace(/\[yourwebsite\.com\]/gi, personal.website);
    }
    if (personal.github) {
      html = html.replace(/\[github\.com\/username\]/gi, personal.github);
    }

    return html;
  }

  replaceSummary(html, summary) {
    const summaryPattern = /\[Write a concise.*?target role\.\]/gi;
    const defaultSummary = 'Dedicated professional with proven expertise and a track record of delivering results. Seeking opportunities to contribute skills and drive organizational success.';
    
    return html.replace(summaryPattern, summary || defaultSummary);
  }

  replaceExperience(html, experiences) {
    if (!experiences || experiences.length === 0) return html;

    // Find experience section
    const expSectionPattern = /<div class="section">[\s\S]*?<h2[^>]*>Work Experience<\/h2>[\s\S]*?<\/div>(?=\s*<div class="section">|\s*<\/div>\s*<\/div>)/i;
    const expMatch = html.match(expSectionPattern);
    
    if (expMatch) {
      let newExpSection = '<div class="section">\n<h2 class="section-title">Work Experience</h2>\n';
      
      experiences.forEach((exp, index) => {
        newExpSection += `
<div class="experience-item">
  <div class="experience-header">
    <div>
      <div class="experience-title">${this.escapeHtml(exp.title)}</div>
      <div class="experience-company">${this.escapeHtml(exp.company)}</div>
    </div>
    <div class="experience-date">${this.escapeHtml(exp.dates)}</div>
  </div>
  <ul class="experience-bullets">
    ${exp.bullets.map(bullet => `<li>${this.escapeHtml(bullet)}</li>`).join('\n    ')}
  </ul>
</div>`;
      });
      
      newExpSection += '\n</div>';
      html = html.replace(expSectionPattern, newExpSection);
    }

    return html;
  }

  replaceEducation(html, education) {
    if (!education || education.length === 0) return html;

    // Find education items and replace
    const eduPattern = /<div class="education-item">[\s\S]*?<\/div>/gi;
    const eduMatches = html.match(eduPattern);
    
    if (eduMatches && eduMatches.length > 0) {
      let eduIndex = 0;
      html = html.replace(eduPattern, (match) => {
        if (eduIndex < education.length) {
          const edu = education[eduIndex++];
          return `<div class="education-item">
  <div class="education-degree">${this.escapeHtml(edu.degree)}</div>
  <div class="education-school">${this.escapeHtml(edu.school)}</div>
  <div class="education-date">${this.escapeHtml(edu.dates)}</div>
</div>`;
        }
        return match;
      });
    }

    return html;
  }

  replaceSkills(html, skills) {
    if (!skills) return html;

    // Replace technical skills
    if (skills.technical && skills.technical.length > 0) {
      const techPattern = /\[JavaScript, React, Node\.js, Python, SQL\]/gi;
      html = html.replace(techPattern, skills.technical.join(', '));
    }

    // Replace tools
    if (skills.tools && skills.tools.length > 0) {
      const toolsPattern = /\[Git, Docker, AWS, Jira, Figma\]/gi;
      html = html.replace(toolsPattern, skills.tools.join(', '));
    }

    // Replace soft skills
    if (skills.soft && skills.soft.length > 0) {
      const softPattern = /\[Leadership, Communication, Problem-solving\]/gi;
      html = html.replace(softPattern, skills.soft.join(', '));
    }

    return html;
  }

  replaceProjects(html, projects) {
    if (!projects || projects.length === 0) return html;

    // Find projects grid
    const projGridPattern = /<div class="projects-grid">[\s\S]*?<\/div>/i;
    const projMatch = html.match(projGridPattern);
    
    if (projMatch) {
      let newProjGrid = '<div class="projects-grid">\n';
      
      projects.forEach(proj => {
        newProjGrid += `  <div class="project-item">
    <div class="project-name">${this.escapeHtml(proj.name)}</div>
    <div class="project-tech">${this.escapeHtml(proj.tech)}</div>
  </div>\n`;
      });
      
      newProjGrid += '</div>';
      html = html.replace(projGridPattern, newProjGrid);
    }

    return html;
  }

  replaceCertifications(html, certifications) {
    if (!certifications || certifications.length === 0) return html;

    // Find certification items
    const certPattern = /<div class="cert-item">.*?<\/div>/gi;
    const certMatches = html.match(certPattern);
    
    if (certMatches) {
      let certIndex = 0;
      html = html.replace(certPattern, (match) => {
        if (certIndex < certifications.length) {
          return `<div class="cert-item">• ${this.escapeHtml(certifications[certIndex++])}</div>`;
        }
        return '';
      });
    }

    return html;
  }

  replaceLanguages(html, languages) {
    if (!languages || languages.length === 0) return html;

    // Find language items
    const langPattern = /<div class="language-item">[\s\S]*?<\/div>/gi;
    const langMatches = html.match(langPattern);
    
    if (langMatches) {
      let langIndex = 0;
      html = html.replace(langPattern, (match) => {
        if (langIndex < languages.length) {
          const lang = languages[langIndex++];
          return `<div class="language-item">
  <span class="language-name">${this.escapeHtml(lang.name)}</span>
  <span class="language-level">${this.escapeHtml(lang.level)}</span>
</div>`;
        }
        return '';
      });
    }

    return html;
  }

  cleanupPlaceholders(html) {
    // Remove any remaining square bracket placeholders
    html = html.replace(/\[[^\]]+\]/g, (match) => {
      // Keep certain formatting brackets
      if (match.match(/\[\d+\]|\[[\w\s]+:\s*[\w\s]+\]/)) {
        return match;
      }
      return '';
    });

    // Remove empty sections
    html = html.replace(/<div class="[^"]*-item">\s*<\/div>/gi, '');
    
    return html;
  }

  escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  getBasicTemplate() {
    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>CV</title>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; margin: 40px; }
        h1 { color: #333; }
        h2 { color: #666; border-bottom: 2px solid #ddd; padding-bottom: 5px; }
        .section { margin-bottom: 20px; }
    </style>
</head>
<body>
    <h1>[Your Name]</h1>
    <p>[Your Professional Title]</p>
    <div class="section">
        <h2>Contact</h2>
        <p>Email: [email@example.com] | Phone: [+1 234-567-8900]</p>
    </div>
    <div class="section">
        <h2>Summary</h2>
        <p>[Professional summary]</p>
    </div>
    <div class="section">
        <h2>Experience</h2>
        <p>[Work experience]</p>
    </div>
    <div class="section">
        <h2>Education</h2>
        <p>[Education details]</p>
    </div>
    <div class="section">
        <h2>Skills</h2>
        <p>[Skills list]</p>
    </div>
</body>
</html>`;
  }

  // Generate CV from data using a specific template
  async generateCV(cvData, templateName = 'modern') {
    const templateHTML = await this.loadTemplate(templateName);
    return this.fillTemplate(templateHTML, cvData);
  }
}

// Export for use in main.js
window.TemplateEngine = TemplateEngine;