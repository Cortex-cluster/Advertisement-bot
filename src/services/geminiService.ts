import { Logger } from '../utils/utils';
import { FileManager } from './fileManager';
import config from '../config/config';

interface GeminiResponse {
  candidates: Array<{
    content: {
      parts: Array<{
        text: string;
      }>;
    };
  }>;
}

interface GeminiKeyInfo {
  key: string;
  requestsToday: number;
  lastUsed: string;
}

/**
 * Gemini AI Service for handling AI responses
 */
export class GeminiService {
  private fileManager: FileManager;
  private apiKeys: GeminiKeyInfo[] = [];
  private currentKeyIndex: number = 0;

  constructor(fileManager: FileManager) {
    this.fileManager = fileManager;
    this.loadApiKeys();
  }

  /**
   * Load Gemini API keys from file
   */
  private async loadApiKeys(): Promise<void> {
    try {
      const data = await this.fileManager.loadSessionData(config.GEMINI_API_KEYS_FILE);
      if (data && Array.isArray(data)) {
        this.apiKeys = data.map((key: any) => ({
          key: typeof key === 'string' ? key : key.key,
          requestsToday: key.requestsToday || 0,
          lastUsed: key.lastUsed || new Date().toISOString().split('T')[0],
        }));
      } else {
        // Initialize with the provided API key - REPLACE WITH YOUR GEMINI API KEY
        this.apiKeys = [{
          key: 'YOUR_GEMINI_API_KEY_HERE',
          requestsToday: 0,
          lastUsed: new Date().toISOString().split('T')[0],
        }];
        await this.saveApiKeys();
      }
      Logger.info(`Loaded ${this.apiKeys.length} Gemini API keys`);
    } catch (error) {
      Logger.error('Error loading Gemini API keys', error);
      // Fallback to default key - REPLACE WITH YOUR GEMINI API KEY
      this.apiKeys = [{
        key: 'YOUR_GEMINI_API_KEY_HERE',
        requestsToday: 0,
        lastUsed: new Date().toISOString().split('T')[0],
      }];
    }
  }

  /**
   * Save API keys to file
   */
  private async saveApiKeys(): Promise<void> {
    try {
      await this.fileManager.saveSessionData(config.GEMINI_API_KEYS_FILE, this.apiKeys);
    } catch (error) {
      Logger.error('Error saving Gemini API keys', error);
    }
  }

  /**
   * Get next available API key
   */
  private getAvailableApiKey(): GeminiKeyInfo | null {
    const today = new Date().toISOString().split('T')[0];

    // Reset daily counters if it's a new day
    for (const keyInfo of this.apiKeys) {
      if (keyInfo.lastUsed !== today) {
        keyInfo.requestsToday = 0;
        keyInfo.lastUsed = today;
      }
    }

    // Find a key with available requests
    for (let i = 0; i < this.apiKeys.length; i++) {
      const keyIndex = (this.currentKeyIndex + i) % this.apiKeys.length;
      const keyInfo = this.apiKeys[keyIndex];
      
      if (keyInfo.requestsToday < config.GEMINI_DAILY_LIMIT) {
        this.currentKeyIndex = keyIndex;
        return keyInfo;
      }
    }

    return null; // All keys exhausted
  }

  /**
   * Generate AI response using Gemini
   */
  async generateResponse(chatHistory: string, userMessage: string): Promise<string | null> {
    try {
      const apiKeyInfo = this.getAvailableApiKey();
      if (!apiKeyInfo) {
        Logger.warn('All Gemini API keys exhausted for today');
        return 'I apologize, but I\'m currently experiencing high demand. Please contact our team directly at 99999999999 for immediate assistance.';
      }

      const prompt = `${config.SYSTEM_PROMPT}\n\n${chatHistory}\n\nUser: ${userMessage}\n\nAssistant:`;

      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKeyInfo.key}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: prompt
            }]
          }],
          generationConfig: {
            maxOutputTokens: config.GEMINI_MAX_TOKENS,
            temperature: 0.7,
          }
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        Logger.error(`Gemini API error: ${response.status} - ${errorText}`);
        
        if (response.status === 429) {
          // Rate limit exceeded, mark this key as exhausted
          apiKeyInfo.requestsToday = config.GEMINI_DAILY_LIMIT;
          await this.saveApiKeys();
          return this.generateResponse(chatHistory, userMessage); // Try next key
        }
        
        return null;
      }

      const data: GeminiResponse = await response.json();
      
      if (data.candidates && data.candidates.length > 0) {
        const aiResponse = data.candidates[0].content.parts[0].text;
        
        // Update usage statistics
        apiKeyInfo.requestsToday++;
        apiKeyInfo.lastUsed = new Date().toISOString().split('T')[0];
        await this.saveApiKeys();
        
        Logger.info(`Generated AI response using key ${this.currentKeyIndex + 1}`);
        return aiResponse.trim();
      } else {
        Logger.warn('No response from Gemini API');
        return null;
      }

    } catch (error) {
      Logger.error('Error generating AI response', error);
      return null;
    }
  }

  /**
   * Add new API key
   */
  async addApiKey(apiKey: string): Promise<void> {
    try {
      const today = new Date().toISOString().split('T')[0];
      this.apiKeys.push({
        key: apiKey,
        requestsToday: 0,
        lastUsed: today,
      });
      await this.saveApiKeys();
      Logger.info('Added new Gemini API key');
    } catch (error) {
      Logger.error('Error adding API key', error);
    }
  }

  /**
   * Get API key statistics
   */
  getStats(): {
    totalKeys: number;
    availableKeys: number;
    totalRequestsToday: number;
    keyStats: Array<{ index: number; requestsToday: number; available: boolean }>;
  } {
    const today = new Date().toISOString().split('T')[0];
    let availableKeys = 0;
    let totalRequestsToday = 0;

    const keyStats = this.apiKeys.map((keyInfo, index) => {
      const isToday = keyInfo.lastUsed === today;
      const requestsToday = isToday ? keyInfo.requestsToday : 0;
      const available = requestsToday < config.GEMINI_DAILY_LIMIT;
      
      if (available) availableKeys++;
      totalRequestsToday += requestsToday;

      return {
        index: index + 1,
        requestsToday,
        available,
      };
    });

    return {
      totalKeys: this.apiKeys.length,
      availableKeys,
      totalRequestsToday,
      keyStats,
    };
  }

  /**
   * Reset daily usage (for testing)
   */
  async resetDailyUsage(): Promise<void> {
    try {
      const today = new Date().toISOString().split('T')[0];
      for (const keyInfo of this.apiKeys) {
        keyInfo.requestsToday = 0;
        keyInfo.lastUsed = today;
      }
      await this.saveApiKeys();
      Logger.info('Reset daily usage for all API keys');
    } catch (error) {
      Logger.error('Error resetting daily usage', error);
    }
  }
}
