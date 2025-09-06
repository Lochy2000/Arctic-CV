/***** Aurora shader (WebGL2) — unchanged core *****/
const VERT = `#version 300 es
const vec2 POS[3] = vec2[3]( vec2(-1.0, -1.0), vec2( 3.0, -1.0), vec2(-1.0,  3.0) );
void main(){ gl_Position = vec4(POS[gl_VertexID], 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
uniform float uTime; uniform float uAmplitude; uniform vec3 uColorStops[3];
uniform vec2 uResolution; uniform float uBlend; out vec4 fragColor;
vec3 permute(vec3 x){return mod(((x*34.0)+1.0)*x,289.0);}
float snoise(vec2 v){
  const vec4 C=vec4(0.211324865405187,0.366025403784439,-0.577350269189626,0.024390243902439);
  vec2 i=floor(v+dot(v,C.yy)); vec2 x0=v-i+dot(i,C.xx);
  vec2 i1=(x0.x>x0.y)?vec2(1.0,0.0):vec2(0.0,1.0);
  vec4 x12=x0.xyxy+C.xxzz; x12.xy-=i1; i=mod(i,289.0);
  vec3 p=permute(permute(i.y+vec3(0.0,i1.y,1.0))+i.x+vec3(0.0,i1.x,1.0));
  vec3 m=max(0.5-vec3(dot(x0,x0),dot(x12.xy,x12.xy),dot(x12.zw,x12.zw)),0.0);
  m*=m; m*=m; vec3 x=2.0*fract(p*C.www)-1.0; vec3 h=abs(x)-0.5;
  vec3 ox=floor(x+0.5); vec3 a0=x-ox;
  m*=1.79284291400159-0.85373472095314*(a0*a0+h*h);
  vec3 g; g.x=a0.x*x0.x+h.x*x0.y; g.yz=a0.yz*x12.xz+h.yz*x12.yw;
  return 130.0*dot(m,g);
}
struct ColorStop { vec3 color; float pos; };
#define COLOR_RAMP(colors, factor, outColor) { \
  int idx=0; for(int i=0;i<2;i++){ bool b=colors[i].pos<=factor; idx=int(mix(float(idx),float(i),float(b))); } \
  ColorStop c=colors[idx]; ColorStop n=colors[idx+1]; \
  float r=n.pos-c.pos; float t=(factor-c.pos)/r; \
  outColor = mix(c.color, n.color, clamp(t,0.0,1.0)); \
}
void main(){
  vec2 uv = gl_FragCoord.xy / uResolution;
  ColorStop cs[3];
  cs[0]=ColorStop(uColorStops[0],0.0); cs[1]=ColorStop(uColorStops[1],0.5); cs[2]=ColorStop(uColorStops[2],1.0);
  vec3 ramp; COLOR_RAMP(cs, uv.x, ramp);
  float h = snoise(vec2(uv.x*2.0 + uTime*0.1, uTime*0.25)) * 0.5 * uAmplitude;
  h = exp(h); h = (uv.y*2.0 - h + 0.2);
  float intensity = 0.6 * h;
  float mid = 0.20;
  float alpha = smoothstep(mid - uBlend*0.5, mid + uBlend*0.5, intensity);
  vec3 col = intensity * ramp;
  fragColor = vec4(col * alpha, alpha);
}`;
const canvas = document.getElementById('aurora');
const gl = canvas.getContext('webgl2', { alpha:true, premultipliedAlpha:true, antialias:true });
if(!gl){ alert('Your browser needs WebGL2 for this demo.'); }
function compile(type, src){ const s=gl.createShader(type); gl.shaderSource(s,src); gl.compileShader(s);
  if(!gl.getShaderParameter(s, gl.COMPILE_STATUS)){ console.error(gl.getShaderInfoLog(s)); gl.deleteShader(s); }
  return s;
}
function program(vs, fs){ const p=gl.createProgram();
  gl.attachShader(p, compile(gl.VERTEX_SHADER, vs));
  gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(p);
  if(!gl.getProgramParameter(p, gl.LINK_STATUS)){ console.error(gl.getProgramInfoLog(p)); }
  return p;
}
const prog = program(VERT, FRAG); gl.useProgram(prog);
const uTime=gl.getUniformLocation(prog,'uTime');
const uAmp=gl.getUniformLocation(prog,'uAmplitude');
const uRes=gl.getUniformLocation(prog,'uResolution');
const uBlend=gl.getUniformLocation(prog,'uBlend');
const uColorStops=gl.getUniformLocation(prog,'uColorStops');
function hexToRgb01(hex){ const m=hex.replace('#','');
  const n=parseInt(m.length===3?m.split('').map(c=>c+c).join(''):m,16);
  return [((n>>16)&255)/255,((n>>8)&255)/255,(n&255)/255];
}
let amplitude=1.0, blend=0.5, colorStops=['#5227FF','#7CFF67','#5227FF'];
gl.uniform1f(uAmp, amplitude); gl.uniform1f(uBlend, blend);
gl.uniform3fv(uColorStops, new Float32Array([...hexToRgb01(colorStops[0]),...hexToRgb01(colorStops[1]),...hexToRgb01(colorStops[2])]));
function resize(){
  const dpr=Math.min(window.devicePixelRatio||1,2);
  const w=Math.floor(innerWidth*dpr), h=Math.floor(innerHeight*dpr);
  if(canvas.width!==w||canvas.height!==h){ canvas.width=w; canvas.height=h; }
  canvas.style.width='100%'; canvas.style.height='100%';
  gl.viewport(0,0,w,h); gl.uniform2f(uRes,w,h);
}
addEventListener('resize', resize); resize();
const vao=gl.createVertexArray(); gl.bindVertexArray(vao);
gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0,0,0,0);
let start=performance.now();
function frame(now){ const t=(now-start)*0.001; gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform1f(uTime,t); gl.drawArrays(gl.TRIANGLES,0,3); requestAnimationFrame(frame); }
requestAnimationFrame(frame);

/***** App wiring  *****/

// Load our CV processing modules
const loadScript = (src) => {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.onload = resolve;
    script.onerror = reject;
    document.head.appendChild(script);
  });
};

// Load modules in sequence
Promise.all([
  loadScript('config.js'),
  loadScript('lib/aiParser.js'),
  loadScript('lib/templateEngine.js'),
  loadScript('lib/pdfExporter.js')
]).then(() => {
  console.log('CV modules loaded successfully');
}).catch(err => {
  console.error('Failed to load CV modules:', err);
});

document.addEventListener('DOMContentLoaded', () => {
  // --- DOM grabs (CV only)
  const messageInput   = document.getElementById('message-input');
  const sendButton     = document.getElementById('send-button');
  const chatMessages   = document.getElementById('chat-messages');
  const typingIndicator= document.getElementById('typing-indicator');
  const tokenCount     = document.getElementById('token-count');
  const quickAnalyze   = document.getElementById('quick-analyze');
  const quickTailor    = document.getElementById('quick-tailor');
  const quickFeedback  = document.getElementById('quick-feedback');
  const cvBrowse       = document.getElementById('cv-browse');
  const cvInput        = document.getElementById('cv-input');
  const cvInline       = document.getElementById('cv-inline');
  const cvInlineName   = document.getElementById('cv-inline-name');
  const cvInlineClear  = document.getElementById('cv-inline-clear');

  // --- Application State Management
  const appState = {
    // CV Data
    cvFileInfo: null,      // {name, size}
    cvRawText: "",         // Original CV text
    cvParsedData: null,    // Structured data from AI parsing
    cvAnalysis: null,      // AI analysis results
    improvedCVData: null,  // Enhanced CV data
    
    // Job Tailoring
    jobDescription: "",    // Target job description
    tailoredCV: null,      // Tailored CV data
    
    // UI State
    currentTemplate: 'modern',
    isProcessing: false,
    currentStep: 'upload', // upload | analyze | tailor | export
    
    // Modules
    aiParser: null,
    templateEngine: null,
    pdfExporter: null
  };

  // Legacy variable mapping for compatibility
  let cvText = appState.cvRawText;
  let cvFileInfo = appState.cvFileInfo;
  let parsedCVData = appState.cvParsedData;
  let improvedCVData = appState.improvedCVData;
  let currentTemplate = appState.currentTemplate;
  let aiParser = appState.aiParser;
  let templateEngine = appState.templateEngine;
  let pdfExporter = appState.pdfExporter;
  
  // Initialize modules when ready
  function initializeModules() {
    if (window.AIParser && window.TemplateEngine && window.PDFExporter && window.ArcticConfig) {
      // Get API key from config
      let apiKey = window.ArcticConfig.getApiKey();
      
      // If no API key is found, prompt for one
      if (!apiKey) {
        apiKey = window.ArcticConfig.promptForApiKey();
        if (!apiKey) {
          addMessage('⚠️ No API key provided. AI features will be disabled.', 'system');
          return false;
        }
      }
      
      appState.aiParser = new window.AIParser(apiKey);
      appState.templateEngine = new window.TemplateEngine();
      appState.pdfExporter = new window.PDFExporter();
      
      // Update legacy references
      aiParser = appState.aiParser;
      templateEngine = appState.templateEngine;
      pdfExporter = appState.pdfExporter;
      
      console.log('AI CV modules initialized');
      
      // Test API connection
      aiParser.testConnection().then(result => {
        if (result.success) {
          console.log('OpenRouter API connection successful');
        } else {
          console.error('OpenRouter API connection failed:', result.error);
          addMessage('⚠️ AI parsing service unavailable. CV features may be limited.', 'system');
        }
      });
      
      return true;
    }
    return false;
  }
  
  // Try to initialize immediately and retry if needed
  if (!initializeModules()) {
    const retryInterval = setInterval(() => {
      if (initializeModules()) {
        clearInterval(retryInterval);
      }
    }, 100);
    
    // Stop trying after 5 seconds
    setTimeout(() => clearInterval(retryInterval), 5000);
  }

  // --- Limits/helpers (unchanged except for token display)
  const MAX_CHARS = 24000, MAX_PAGES_PDF = 20, MAX_FILE_BYTES = 6 * 1024 * 1024;
  const estTokens = s => Math.ceil((s?.length || 0) / 4);
  const extOf = f => (f.name.split('.').pop() || '').toLowerCase();
  const clampText = s => !s ? "" : (s.length > MAX_CHARS ? s.slice(0, MAX_CHARS) + "\n\n[TRUNCATED]" : s);

  function updateCounts(){
    const totalTok = estTokens(cvText);
    tokenCount.textContent = (cvText || cvFileInfo) ? String(totalTok) : '–';
    // Show/hide inline attachment bar
    if (cvFileInfo) {
      cvInline.hidden = false;
      cvInlineName.textContent = cvFileInfo.name;
    } else {
      cvInline.hidden = true;
      cvInlineName.textContent = "No file";
    }
  }
  function showTyping(){ typingIndicator?.classList.remove('hidden'); chatMessages?.scrollTo(0, chatMessages.scrollHeight); }
  function hideTyping(){ typingIndicator?.classList.add('hidden'); }
  function escapeHtml(s){ return s.replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])); }

  function clearCv(confirmFirst = true) {
    if (confirmFirst && !(cvFileInfo || cvText)) return;
    if (confirmFirst && !confirm("Remove CV upload/paste?")) return;
    cvText = ""; cvFileInfo = null; parsedCVData = null;
    if (cvInput) cvInput.value = "";
    updateCounts();
  }


  function addMessage(content, sender){
    if (!chatMessages) return;
    const wrap=document.createElement('div');
    wrap.className=`message ${sender}-message`;

    // Improved formatting for bot feedback
    if(sender==='bot' && /SUMMARY FEEDBACK/i.test(content)){
      // Extract sections and bullet points
      let html = '';
      const sections = content.split(/\*\*([A-Za-z &]+)\*\*/g).filter(Boolean);
      if (sections.length > 1) {
        html += `<div class="feedback-list">`;
        for(let i=0; i<sections.length; i+=2){
          const title = sections[i].trim();
          const body = sections[i+1] ? sections[i+1].trim() : '';
          if(title && body){
            html += `<div class="feedback-section"><strong>${escapeHtml(title)}</strong><ul>`;
            // Split body into bullet points
            body.split(/\*\s+/).filter(Boolean).forEach(point => {
              html += `<li>${escapeHtml(point.trim())}</li>`;
            });
            html += `</ul></div>`;
          }
        }
        html += `</div>`;
      } else {
        // Fallback: just show as preformatted text
        html = `<pre style="white-space:pre-wrap">${escapeHtml(content)}</pre>`;
      }
      wrap.innerHTML = `<div class="message-content">${html}</div>`;
    } else {
      wrap.innerHTML = `<div class="message-content">${escapeHtml(content)}</div>`;
    }
    chatMessages.appendChild(wrap);
    setTimeout(()=> chatMessages.scrollTop = chatMessages.scrollHeight, 40);
  }


  // --- Browse buttons
  cvBrowse?.addEventListener('click', ()=> cvInput?.click());
  cvInput?.addEventListener('change', ()=> { const f=cvInput.files?.[0]; if(f) handleCvFile(f); });
  cvInlineClear?.addEventListener('click', ()=> clearCv(true));

  // --- File parsing (unchanged logic)
  async function handleCvFile(file){
    const text=await parseFile(file);
    
    // Update state
    appState.cvFileInfo = {name:file.name,size:file.size};
    appState.cvRawText = text || "";
    
    // Update legacy variables
    cvFileInfo = appState.cvFileInfo;
    cvText = appState.cvRawText;
    
    if(text) {
      // Parse CV data using AI when file is uploaded
      if (aiParser) {
        addMessage('🤖 Analyzing CV with AI...', 'system');
        
        try {
          appState.cvParsedData = await aiParser.parseCV(text);
          parsedCVData = appState.cvParsedData;
          console.log('AI Parsed CV data:', parsedCVData);
          
          // Show parsed data summary in chat
          const techSkills = parsedCVData.skills?.technical?.length || 0;
          const toolsSkills = parsedCVData.skills?.tools?.length || 0;
          const softSkills = parsedCVData.skills?.soft?.length || 0;
          const totalSkills = techSkills + toolsSkills + softSkills;
          
          const dataPreview = `
✅ CV Analyzed by AI:
• Name: ${parsedCVData.personal?.name || 'Not found'}
• Title: ${parsedCVData.personal?.title || 'Not found'}
• Email: ${parsedCVData.personal?.email || 'Not found'}
• Phone: ${parsedCVData.personal?.phone || 'Not found'}
• Location: ${parsedCVData.personal?.location || 'Not found'}
• Summary: ${parsedCVData.summary ? parsedCVData.summary.substring(0, 80) + '...' : 'Not found'}
• Experience entries: ${parsedCVData.experience?.length || 0}
• Education entries: ${parsedCVData.education?.length || 0}
• Skills: ${totalSkills} total (Tech: ${techSkills}, Tools: ${toolsSkills}, Soft: ${softSkills})
• Projects: ${parsedCVData.projects?.length || 0}
• Certifications: ${parsedCVData.certifications?.length || 0}
          `;
          addMessage(dataPreview.trim(), 'system');
          
        } catch (error) {
          console.error('AI parsing failed:', error);
          addMessage('❌ AI parsing failed. Using basic extraction...', 'system');
          
          // Fallback to basic parsing
          parsedCVData = aiParser.basicFallbackParsing(text);
        }
      } else {
        addMessage('⚠️ AI parser not loaded yet. Please wait and try again.', 'system');
      }
    }
    updateCounts();
  }

  async function parseFile(file){
    if(file.size > MAX_FILE_BYTES){ alert("File too large (>6MB)"); return null; }
    const ext=extOf(file);
    try{
      if(["txt","md","json","csv"].includes(ext)){
        const txt = await file.text();
        return clampText(txt);
      }
      if(ext==="pdf"){
        const buf=await file.arrayBuffer();
        const pdf=await pdfjsLib.getDocument({ data: buf }).promise;
        const pageCount=Math.min(pdf.numPages, MAX_PAGES_PDF);
        let full="";
        for(let p=1;p<=pageCount;p++){
          const page=await pdf.getPage(p);
          const content=await page.getTextContent();
          const pageText=content.items.map(i=>i.str).join(" ");
          full += pageText + "\n\n";
          if(full.length > MAX_CHARS) break;
        }
        return clampText(full.trim());
      }
      if(ext==="docx"){
        const buf=await file.arrayBuffer();
        const result=await mammoth.extractRawText({ arrayBuffer: buf });
        return clampText(result.value || "");
      }
      alert("Unsupported file type"); return null;
    }catch(err){
      console.error("parse error:", err);
      alert("Parse failed"); return null;
    }
  }

  // --- Prompt builder (unchanged, tiny copy edits)
  function buildPrompt(userMessage, mode){
    const cvChunk = cvText?.trim()
      ? `\n\n[USER_CV]\n${clampText(cvText.trim())}`
      : (cvFileInfo ? `\n\n[USER_CV_FILE_ONLY] name=${cvFileInfo.name}, size=${cvFileInfo.size}` : "");
    // Enhanced prompt engineering for stronger review and tailoring
    const checklist = `Checklist for CV review:
1. Is the professional summary concise, achievement-focused, and tailored to the target role?
2. Are key skills and technologies clearly highlighted and relevant?
3. Is work experience described using the STAR method (Situation, Task, Action, Result) and are achievements quantified?
4. Are there any gaps, inconsistencies, or missing information (dates, employers, education, etc.)?
5. Is formatting clear, consistent, and ATS-friendly?
6. Are projects prioritized and described with impact and technologies?
7. Is contact information professional and complete?
8. Are awards and certifications relevant and formatted consistently?
9. Is the CV free of unnecessary repetition and fluff?
10. Is the CV printable and easy to scan?
If any information is missing, ask the user for clarification or to provide key details before generating the final CV.`;

    const task = mode === "tailor"
      ? `Task: You will receive a job description from the user. Analyze how well the CV matches this specific role and provide targeted advice for tailoring it. Focus on:
- Keywords that should be added
- Experience bullets that should be emphasized
- Skills to prioritize
- Summary rewrite suggestions`
      : mode === "feedback"
      ? `Task: Give concise, prioritized feedback (bullets) to improve the CV, referencing the checklist above. Include 3–5 quick wins and any critical gaps. Ask for missing information if needed.`
      : mode === "analyze"
      ? `Task: Provide a comprehensive CV analysis including:
- Overall quality score (0-100)
- Section-by-section breakdown
- ATS compatibility assessment
- Top strengths and weaknesses
- Specific improvement recommendations`
      : `Task: Reply helpfully about tailoring or feedback on the CV, referencing the checklist above.`;

    return `You are ArcticBot, a calm, precise CV assistant.\nGuidelines:\n- Be direct, no fluff. UK spelling.\n- If any section says FILE_ONLY, ask the user to paste key text excerpts.\n- If user provides a job description in their message, tailor the CV specifically for that role.\n\n${checklist}\n\n${task}\n\nUser message: ${userMessage || (mode==="tailor"?"Please tailor my CV.":"Please review my CV.")}\n\n${cvChunk}`;
  }

  // --- OpenRouter AI Integration
  async function getBotResponse(prompt, mode = 'chat') {
    // Check if AI parser is initialized
    if (!aiParser) {
      return "⚠️ AI system is still loading. Please wait a moment and try again.";
    }

    console.log("[ArcticBot] Processing request:", mode);
    
    try {
      // Use the appropriate model based on the task
      const model = mode === 'analyze' ? aiParser.models.analyzer :
                    mode === 'tailor' ? aiParser.models.writer :
                    aiParser.models.reviewer;
      
      const response = await aiParser.callOpenRouter(prompt, model);
      
      // Update token count
      const tokens = estTokens(prompt) + estTokens(response);
      if (tokenCount) tokenCount.textContent = tokens;
      
      return response || "I couldn't generate a response. Please try again.";
    } catch (error) {
      console.error('AI response error:', error);
      return "❌ AI service error. Please check your API key and try again.";
    }
  }

  // --- Send flow
  // Approval state for download
  let planApproved = false;
  let lastImprovedCV = "";

  async function sendMessage(mode=null){
    const text=(messageInput?.value||"").trim();
    if(!text && !mode) return;
    
    // Show user message with CV attachment indicator
    const userMsg = text || (mode==='tailor'?'Tailor my CV':'Quick feedback on my CV');
    addMessage(userMsg, 'user');
    
    // Show CV attachment status
    if (cvFileInfo || cvText) {
      const attachmentMsg = `📎 CV attached: ${cvFileInfo ? cvFileInfo.name : 'Pasted text'} (${estTokens(cvText)} tokens)`;
      addMessage(attachmentMsg, 'system');
    }
    
    if (messageInput) messageInput.value='';
    showTyping();
    const prompt = buildPrompt(text, mode||'chat');
    const reply = await getBotResponse(prompt, mode||'chat');
    hideTyping();
    
    // Display the bot's response
    addMessage(reply, 'bot');
    
    // Handle special modes with new AI features
    if (parsedCVData && aiParser) {
      if (mode === 'analyze') {
        // Already handled in the prompt, but we can add export options
        showExportOptions('analysis');
      }
      else if (mode === 'tailor' && text) {
        // Tailor CV for job description provided
        addMessage('🎯 Now tailoring your CV for this specific role...', 'system');
        showTyping();
        
        try {
          appState.jobDescription = text;
          appState.tailoredCV = await aiParser.tailorCV(parsedCVData, text);
          improvedCVData = appState.tailoredCV;
          
          hideTyping();
          addMessage('✅ CV successfully tailored for the role!', 'system');
          showExportOptions('tailored');
        } catch (error) {
          console.error('Tailoring failed:', error);
          hideTyping();
          addMessage('❌ Failed to tailor CV. Please try again.', 'system');
        }
      }
      else if (mode === 'feedback') {
        // Feedback already provided, show export options
        showExportOptions('original');
      }
    }
  }

  // Show export options based on CV type
  function showExportOptions(cvType) {
    const optionsDiv = document.createElement('div');
    optionsDiv.className = 'export-options';
    optionsDiv.style.cssText = 'margin: 20px 0; padding: 15px; background: rgba(82, 39, 255, 0.1); border-radius: 10px;';
    
    let title, cvData;
    if (cvType === 'tailored') {
      title = '\ud83c\udf89 Your Tailored CV is Ready!';
      cvData = appState.tailoredCV || parsedCVData;
    } else if (cvType === 'analysis') {
      title = '\ud83d\udcca CV Analysis Complete';
      cvData = parsedCVData;
    } else {
      title = '\ud83d\udcc4 CV Export Options';
      cvData = parsedCVData;
    }
    
    optionsDiv.innerHTML = `
      <h3 style="margin: 0 0 10px 0; color: #7CFF67;">${title}</h3>
      <p style="margin: 0 0 15px 0; opacity: 0.9;">Choose a template for your CV:</p>
      <div class="actions" style="display: flex; gap: 10px; flex-wrap: wrap;">
        <button class="pill" onclick="generateAndDownloadCV('modern', '${cvType}')">Modern Template</button>
        <button class="pill" onclick="generateAndDownloadCV('classic', '${cvType}')">Classic Template</button>
        <button class="pill" onclick="generateAndDownloadCV('minimal', '${cvType}')">Minimal Template</button>
        <button class="pill" onclick="generateAndDownloadCV('professional', '${cvType}')">Professional Template</button>
      </div>
    `;
    
    chatMessages.appendChild(optionsDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  async function generateAndDownloadCV(template = 'modern', cvType = 'original') {
    // Validate we have the necessary data and modules
    if (!templateEngine || !pdfExporter) {
      alert('CV modules are still loading. Please wait a moment and try again.');
      return;
    }

    // Determine which CV data to use
    let cvData;
    if (cvType === 'tailored' && appState.tailoredCV) {
      cvData = appState.tailoredCV;
    } else if (improvedCVData) {
      cvData = improvedCVData;
    } else {
      cvData = parsedCVData;
    }

    if (!cvData) {
      alert('No CV data available. Please upload a CV first.');
      return;
    }
    
    // Update template selection
    currentTemplate = template;
    appState.currentTemplate = template;
    
    console.log('Using CV data for generation:', cvData);

    try {
      // Show loading state
      const generateBtn = document.getElementById('generate-cv-btn');
      if (generateBtn) {
        generateBtn.textContent = 'Generating CV...';
        generateBtn.disabled = true;
      }

      // Validate CV data has required fields
      if (!cvData.personal || !cvData.personal.name) {
        // If missing personal data, try to extract from the original text
        if (cvText && cvParser) {
          const freshParse = cvParser.parse(cvText);
          cvData.personal = freshParse.personal || cvData.personal;
        }
      }

      // Generate CV HTML
      const cvHTML = await templateEngine.generateCV(cvData, currentTemplate);
      console.log('Generated CV HTML');

      // Generate filename with type and template
      const baseFilename = pdfExporter.generateFilename(cvData);
      const filename = baseFilename.replace('.pdf', `-${cvType}-${template}.pdf`);

      // Download as PDF
      await pdfExporter.downloadPDF(cvHTML, filename);
      
      addMessage(`✅ Your ${cvType} CV has been generated with ${template} template!`, 'bot');

      // Update button
      if (generateBtn) {
        generateBtn.textContent = 'Download CV Again';
        generateBtn.disabled = false;
      }

      // Add template selector
      showTemplateSelector();

    } catch (error) {
      console.error('CV generation error:', error);
      addMessage('❌ Sorry, there was an error generating your CV. Please try again.', 'bot');
      
      const generateBtn = document.getElementById('generate-cv-btn');
      if (generateBtn) {
        generateBtn.textContent = 'Generate CV & Download PDF';
        generateBtn.disabled = false;
      }
    }
  }

  function showTemplateSelector() {
    let templateDiv = document.getElementById('template-selector');
    if (!templateDiv) {
      templateDiv = document.createElement('div');
      templateDiv.id = 'template-selector';
      templateDiv.style.margin = '16px 0';
      templateDiv.style.textAlign = 'center';
      templateDiv.innerHTML = `
        <label style="margin-right: 10px;">Choose template:</label>
        <select id="template-select" class="pill" style="padding: 8px 16px;">
          <option value="modern">Modern</option>
          <option value="classic">Classic</option>
          <option value="minimal">Minimal</option>
          <option value="professional">Professional</option>
          <option value="creative">Creative</option>
        </select>
        <button class="pill" style="margin-left: 10px;" onclick="regenerateWithTemplate()">Apply Template</button>
      `;
      chatMessages.appendChild(templateDiv);
      
      // Set current template
      document.getElementById('template-select').value = currentTemplate;
    }
  }

  window.regenerateWithTemplate = async function() {
    const select = document.getElementById('template-select');
    if (select) {
      currentTemplate = select.value;
      await generateAndDownloadCV();
    }
  };

  // --- Events (guarded)
  sendButton?.addEventListener('click', ()=> sendMessage());
  messageInput?.addEventListener('keydown', e=>{ if(e.key==='Enter'){ e.preventDefault(); sendMessage(); }});
  quickAnalyze?.addEventListener('click', ()=> sendMessage('analyze'));
  quickTailor?.addEventListener('click', ()=> sendMessage('tailor'));
  quickFeedback?.addEventListener('click', ()=> sendMessage('feedback'));

  // Make functions globally accessible
  window.generateAndDownloadCV = generateAndDownloadCV;
  window.regenerateWithTemplate = function() {
    const select = document.getElementById('template-select');
    if (select) {
      currentTemplate = select.value;
      generateAndDownloadCV(currentTemplate, 'original');
    }
  };
  
  // Init
  updateCounts();
});

