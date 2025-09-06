<img width="1536" height="1024" alt="image" src="https://github.com/user-attachments/assets/c0c319c5-5ecd-4a26-9013-af1d24fe893d" />


# Arctic AI CV Project

An AI-powered CV optimization and generation tool that uses OpenRouter API for intelligent CV parsing and tailoring.

## Setup Instructions

1. **Get an OpenRouter API Key**
   - Visit https://openrouter.ai/keys
   - Create a free account and generate an API key

2. **Run the Application**
   - Start a local server using Python:
     ```bash
     npm start
     # or manually:
     python -m http.server 8000
     ```
   - Open http://localhost:8000/main.html in your browser

3. **Configure API Key**
   - When you first use the application, you'll be prompted to enter your OpenRouter API key
   - The key will be saved in your browser's localStorage for future sessions
   - You can also manually set it by copying `.env.example` to `.env` (though this isn't used by the browser app)

## Features

- AI-powered CV parsing and analysis
- CV tailoring for specific job descriptions  
- Multiple CV template options
- PDF export functionality
- Support for PDF, DOCX, TXT, MD, and JSON file formats

## Issues Fixed

1. **Invalid Model IDs**: Updated to use correct OpenRouter model IDs:
   - `meta-llama/llama-3.1-8b-instruct:free`
   - `google/gemma-2-9b-it:free`
   - `mistralai/mistral-7b-instruct:free`

2. **Security**: Removed hardcoded API key from source code. Now uses secure browser storage.

## Project Structure

- `main.html` - Main application interface
- `main.js` - Core application logic
- `config.js` - Configuration management
- `lib/aiParser.js` - AI-powered CV parsing
- `lib/templateEngine.js` - CV template rendering
- `lib/pdfExporter.js` - PDF export functionality
- `cv-templates/` - CV template HTML files
- `portfolio-templates/` - Portfolio template HTML files
