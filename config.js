/**
 * Configuration Module
 * Handles API keys and environment configuration
 */

// Configuration object
const CONFIG = {
  // OpenRouter API Key - Should be set via environment variable or prompt
  OPENROUTER_API_KEY: null,
  
  // API Configuration
  API_BASE_URL: 'https://openrouter.ai/api/v1/chat/completions',
  
  // Application settings
  MAX_FILE_SIZE: 6 * 1024 * 1024, // 6MB
  MAX_CHARS: 24000,
  MAX_PAGES_PDF: 20
};

// Function to set API key
function setApiKey(key) {
  if (key && key.trim()) {
    CONFIG.OPENROUTER_API_KEY = key.trim();
    localStorage.setItem('openrouter_api_key', key.trim());
    return true;
  }
  return false;
}

// Function to get API key
function getApiKey() {
  // First check if already set
  if (CONFIG.OPENROUTER_API_KEY) {
    return CONFIG.OPENROUTER_API_KEY;
  }
  
  // Try to get from localStorage
  const storedKey = localStorage.getItem('openrouter_api_key');
  if (storedKey) {
    CONFIG.OPENROUTER_API_KEY = storedKey;
    return storedKey;
  }
  
  return null;
}

// Function to prompt for API key
function promptForApiKey() {
  const key = prompt('Please enter your OpenRouter API key:\n\nYou can get one for free at https://openrouter.ai/keys');
  if (setApiKey(key)) {
    return key;
  }
  return null;
}

// Export configuration
window.ArcticConfig = {
  CONFIG,
  setApiKey,
  getApiKey,
  promptForApiKey
};