// Google Cloud Translation service using service account authentication
import { TranslationServiceClient } from '@google-cloud/translate';
import path from 'path';
import { fileURLToPath } from 'url';

// Get __dirname equivalent in ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Initialize the Translation service client
let translationClient = null;
let isInitialized = false;

const initializeTranslationClient = () => {
  if (isInitialized) return translationClient;
  
  try {
    // Check if GOOGLE_APPLICATION_CREDENTIALS is set
    const credentialsPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
    if (!credentialsPath) {
      console.warn('Google Cloud credentials not configured. GOOGLE_APPLICATION_CREDENTIALS not set.');
      return null;
    }
    
    // Resolve the full path to the credentials file
    const fullPath = path.resolve(__dirname, '..', credentialsPath);
    
    // Initialize the client with service account credentials
    translationClient = new TranslationServiceClient({
      keyFilename: fullPath,
    });
    
    isInitialized = true;
    console.log('✅ Google Cloud Translation client initialized successfully');
    return translationClient;
  } catch (error) {
    console.error('❌ Failed to initialize Google Cloud Translation client:', error.message);
    return null;
  }
};

// Translate text using Google Cloud Translation API
export const translateTextWithGoogle = async (text, sourceLanguage, targetLanguage) => {
  // Initialize client if not already done
  const client = initializeTranslationClient();
  if (!client) {
    throw new Error('Google Cloud Translation client not initialized');
  }
  
  try {
    const projectId = await client.getProjectId();
    
    const request = {
      parent: `projects/${projectId}/locations/global`,
      contents: [text],
      mimeType: 'text/plain',
      sourceLanguageCode: sourceLanguage,
      targetLanguageCode: targetLanguage,
    };
    
    // Run request
    const [response] = await client.translateText(request);
    
    // Extract translated text
    const translatedText = response.translations[0].translatedText;
    
    return {
      translatedText,
      detectedLanguage: response.translations[0].detectedLanguageCode || sourceLanguage,
      quality: 100, // Google Translate is considered high quality
      method: 'google_cloud_api',
      service: 'Google Cloud Translation API'
    };
  } catch (error) {
    console.error('Google Cloud Translation error:', error.message);
    throw error;
  }
};

// Health check for Google Cloud Translation service
export const checkGoogleTranslationHealth = async () => {
  try {
    const client = initializeTranslationClient();
    if (!client) {
      return {
        enabled: false,
        configured: false,
        message: 'Google Cloud credentials not configured'
      };
    }
    
    // Try to get supported languages as a health check
    const projectId = await client.getProjectId();
    const request = {
      parent: `projects/${projectId}/locations/global`,
      displayLanguageCode: 'en',
    };
    
    await client.getSupportedLanguages(request);
    
    return {
      enabled: true,
      configured: true,
      message: 'Google Cloud Translation service is working properly'
    };
  } catch (error) {
    return {
      enabled: false,
      configured: true,
      message: `Google Cloud Translation service error: ${error.message}`
    };
  }
};