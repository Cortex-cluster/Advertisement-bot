/// <reference types="node" />
import * as qrcode from 'qrcode-terminal';
import { Message, Contact, Logger, RateLimiter, delay } from '../utils/utils';
import { FileManager } from '../services/fileManager';
import { GeminiService } from '../services/geminiService';
import { MarketingService } from '../services/marketingService';
import config from '../config/config';

// Import WhatsApp Web.js - using require for compatibility
const { Client, LocalAuth } = require('whatsapp-web.js');

/**
 * WhatsApp Marketing Bot with AI Integration
 */
export class WhatsAppBot {
  private client: any;
  private isInitialized: boolean = false;
  private messageQueue: Array<{ contact: Contact; message: Message }> = [];
  private isProcessingQueue: boolean = false;
  private rateLimiter: RateLimiter;
  private fileManager: FileManager;
  private geminiService: GeminiService;
  private marketingService: MarketingService;
  private marketingInterval?: NodeJS.Timeout;

  constructor() {
    this.rateLimiter = new RateLimiter(
      config.RATE_LIMIT_PER_MINUTE,
      config.RATE_LIMIT_PER_HOUR
    );
    this.fileManager = new FileManager();
    this.geminiService = new GeminiService(this.fileManager);
    this.marketingService = new MarketingService(this.fileManager);
  }

  /**
   * Initialize the WhatsApp client
   */
  async initialize(): Promise<void> {
    try {
      Logger.info('🚀 Initializing WhatsApp Bot...');

      this.client = new Client({
        authStrategy: new LocalAuth(),
        puppeteer: {
          headless: true,
          args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage',
            '--disable-accelerated-2d-canvas',
            '--no-first-run',
            '--no-zygote',
            '--single-process',
            '--disable-gpu'
          ]
        }
      });

      this.setupEventHandlers();
      await this.client.initialize();
      
    } catch (error) {
      Logger.error('Failed to initialize WhatsApp bot', error);
      throw error;
    }
  }

  /**
   * Start the bot (alias for initialize)
   */
  async start(): Promise<void> {
    await this.initialize();
  }

  /**
   * Setup event handlers
   */
  private setupEventHandlers(): void {
    this.client.on('qr', (qr: string) => {
      Logger.info('📱 Scan QR Code:');
      qrcode.generate(qr, { small: true });
    });

    this.client.on('ready', () => {
      Logger.info('✅ WhatsApp Bot is ready!');
      this.isInitialized = true;
      this.startProcessingQueue();
      this.startMarketingCampaign();
    });

    this.client.on('message', async (message: any) => {
      try {
        // Skip group messages
        if (message.from && message.from.includes('@g.us')) {
          Logger.debug(`Skipping group message from ${message.from}`);
          return;
        }

        // Skip status/broadcast messages
        if (message.from && message.from.includes('@broadcast')) {
          Logger.debug(`Skipping broadcast message from ${message.from}`);
          return;
        }

        // Skip newsletter/channel messages
        if (message.from && message.from.includes('@newsletter')) {
          Logger.debug(`Skipping newsletter message from ${message.from}`);
          return;
        }

        // // Skip if not from individual user (accept both @c.us and @lid formats)
        // if (!message.from || (!message.from.includes('@c.us') && !message.from.includes('@lid'))) {
        //   Logger.debug(`Skipping non-individual message from ${message.from}`);
        //   return;
        // }

        // Extract phone number from message (simple approach - remove all non-digits)
        let phoneNumber = '';
        let originalId = message.from;
        
        if (message.from) {
          // Remove ALL non-numeric characters (this handles @lid, @c.us, etc.)
          phoneNumber = message.from.replace(/[^0-9]/g, "");
        }

        // Validate phone number length (should be 10-15 digits)
        if (!phoneNumber || phoneNumber.length < 10 || phoneNumber.length > 15) {
          Logger.debug(`Skipping message - invalid phone number length: ${phoneNumber} (from ${message.from})`);
          return;
        }

        Logger.info(`📥 Received message from ${phoneNumber}: ${message.body?.substring(0, 50) || 'No body'}...`);

        // Convert @lid format to @c.us format for sending replies
        let replyId = originalId;
        if (originalId && originalId.includes('@lid')) {
          // Convert @lid to @c.us format for WhatsApp Web.js compatibility
          replyId = originalId.replace('@lid', '@c.us');
          Logger.debug(`🔄 Converted reply ID: ${originalId} -> ${replyId}`);
        }

        // Create a basic contact object without calling getContact()
        const contact: Contact = {
          id: replyId, // Use converted WhatsApp ID for sending replies
          number: phoneNumber, // Use extracted phone number for display/logging
          name: message._data?.notifyName || message.pushname || 'Unknown',
          pushname: message._data?.notifyName || message.pushname || 'Unknown',
          isBusiness: false,
          isGroup: false
        };

        // Create a simple message object
        const simpleMessage: Message = {
          from: message.from,
          to: message.to,
          body: message.body || '',
          timestamp: message.timestamp || Date.now(),
          type: message.type || 'chat',
          author: message.author
        };

        await this.addToQueue(contact, simpleMessage);
        
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        Logger.error(`Error handling message: ${errorMessage}`);
      }
    });

    this.client.on('disconnected', (reason: string) => {
      Logger.warn(`⚠️ WhatsApp client disconnected: ${reason}`);
      this.isInitialized = false;
      this.stopMarketingCampaign();
    });

    this.client.on('auth_failure', () => {
      Logger.error('❌ Authentication failed');
      this.isInitialized = false;
    });
  }

  /**
   * Add message to processing queue
   */
  private async addToQueue(contact: Contact, message: Message): Promise<void> {
    this.messageQueue.push({ contact, message });
    Logger.info(`📥 Message queued from ${contact.number} (Queue: ${this.messageQueue.length})`);
  }

  /**
   * Start processing message queue
   */
  private startProcessingQueue(): void {
    if (this.isProcessingQueue) return;
    
    this.isProcessingQueue = true;
    Logger.info('🔄 Started message processing queue');
    
    setInterval(async () => {
      if (this.messageQueue.length > 0) {
        const { contact, message } = this.messageQueue.shift()!;
        await this.processMessage(contact, message);
      }
    }, config.MESSAGE_DELAY);
  }

  /**
   * Process individual message
   */
  private async processMessage(contact: Contact, message: Message): Promise<void> {
    try {
      const messagePreview = message.body ? message.body.substring(0, 50) : 'No content';
      Logger.info(`📝 Processing message from ${contact.number}: ${messagePreview}...`);

      // Save user message to chat file
      await this.fileManager.saveChatMessage(contact.number, message.body || '', 'user');

      // Skip empty messages
      if (!message.body || message.body.trim() === '') {
        Logger.info(`Skipping empty message from ${contact.number}`);
        return;
      }

      // Check if it's a target number (marketing prospect)
      const isTargetNumber = this.marketingService.isTargetNumber(contact.number);

      if (isTargetNumber) {
        Logger.info(`🎯 Target number ${contact.number} responded - generating AI response`);
      }

      // Generate AI response using Gemini
      const aiResponse = await this.geminiService.generateResponse(
        contact.number,
        message.body
      );

      if (aiResponse) {
        // Use the original contact ID which maintains the correct format (@c.us or @lid)
        await this.sendMessage(contact.id, aiResponse);
        
        // Save bot response to chat file
        await this.fileManager.saveChatMessage(contact.number, aiResponse, 'bot');
        
        Logger.info(`✅ AI response sent to ${contact.number}`);
      }

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      Logger.error(`Error processing message from ${contact.number}: ${errorMessage}`);
      
      // Send error message to user only if we can identify them
      try {
        if (contact.number) {
          await this.sendMessage(contact.id, config.ERROR_MESSAGE);
        }
      } catch (sendError) {
        Logger.error('Failed to send error message', sendError);
      }
    }
  }

  /**
   * Start marketing campaign
   */
  private startMarketingCampaign(): void {
    if (this.marketingInterval) return;

    Logger.info('📢 Starting marketing campaign...');
    this.marketingService.startCampaign();

    // Process first message immediately
    this.processNextMarketingMessage();

    // Set interval for subsequent messages
    this.marketingInterval = setInterval(() => {
      this.processNextMarketingMessage();
    }, config.MESSAGE_SEND_DELAY);
  }

  /**
   * Stop marketing campaign
   */
  private stopMarketingCampaign(): void {
    if (this.marketingInterval) {
      clearInterval(this.marketingInterval);
      this.marketingInterval = undefined;
      this.marketingService.stopCampaign();
      Logger.info('📢 Marketing campaign stopped');
    }
  }

  /**
   * Validate if number exists on WhatsApp
   */
  private async validateWhatsAppNumber(phoneNumber: string): Promise<boolean> {
    try {
      const sanitizedNumber = this.sanitizeNumber(phoneNumber);
      
      // Ensure number has country code (add +91 for Indian numbers)
      let formattedNumber = sanitizedNumber;
      if (sanitizedNumber.length === 10 && !sanitizedNumber.startsWith('91')) {
        formattedNumber = `91${sanitizedNumber}`;
      }
      
      const numberId = `${formattedNumber}@c.us`;
      
      // Check if the number is registered on WhatsApp
      const isRegistered = await this.client.isRegisteredUser(numberId);
      
      Logger.info(`📋 Number validation result for ${formattedNumber}: ${isRegistered ? '✅ Valid' : '❌ Not registered'}`);
      return isRegistered;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      Logger.warn(`Failed to validate WhatsApp number ${phoneNumber}: ${errorMessage}`);
      return false;
    }
  }

  /**
   * Process next marketing message with validation
   */
  private async processNextMarketingMessage(): Promise<void> {
    try {
      const nextNumber = this.marketingService.getNextNumber();
      
      if (!nextNumber) {
        Logger.info('✅ Marketing campaign completed - all numbers processed');
        this.stopMarketingCampaign();
        return;
      }

      const sanitizedNumber = this.sanitizeNumber(nextNumber);
      Logger.info(`📋 Processing number: ${sanitizedNumber}`);

      // Validate if number exists on WhatsApp
      const isValidWhatsAppNumber = await this.validateWhatsAppNumber(sanitizedNumber);
      
      if (!isValidWhatsAppNumber) {
        Logger.warn(`❌ Skipping invalid/non-existent WhatsApp number: ${sanitizedNumber}`);
        await this.marketingService.recordResult(sanitizedNumber, false, 'Number not registered on WhatsApp');
        
        // Continue with next number in the campaign
        setTimeout(() => this.processNextMarketingMessage(), 2000);
        return;
      }

      // Format number with country code for sending
      let formattedNumber = sanitizedNumber;
      if (sanitizedNumber.length === 10 && !sanitizedNumber.startsWith('91')) {
        formattedNumber = `91${sanitizedNumber}`;
      }

      Logger.info(`📤 Sending marketing message to: ${formattedNumber}`);

      // Send marketing message
      const chatId = `${formattedNumber}@c.us`;
      const advertisementMessage = this.marketingService.getAdvertisementMessage();

      try {
        await this.sendMessage(chatId, advertisementMessage);
        
        // Create chat file and save the sent message
        await this.fileManager.saveChatMessage(sanitizedNumber, advertisementMessage, 'bot');
        
        // Record successful send
        await this.marketingService.recordResult(sanitizedNumber, true);
        
        Logger.info(`✅ Marketing message sent successfully to ${formattedNumber}`);
        
      } catch (error) {
        // Record failed send
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        await this.marketingService.recordResult(sanitizedNumber, false, errorMessage);
        Logger.error(`❌ Failed to send marketing message to ${formattedNumber}: ${errorMessage}`);
      }

    } catch (error) {
      Logger.error('Error processing marketing message', error);
    }
  }

  /**
   * Send message with retry logic
   */
  async sendMessage(chatId: string, message: string): Promise<void> {
    let attempts = 0;
    const maxAttempts = config.MAX_RETRY_ATTEMPTS;

    while (attempts < maxAttempts) {
      try {
        if (!this.isInitialized) {
          throw new Error('Bot not initialized');
        }

        await this.client.sendMessage(chatId, message);
        return; // Success
        
      } catch (error) {
        attempts++;
        
        if (attempts >= maxAttempts) {
          Logger.error(`Failed to send message after ${maxAttempts} attempts`);
          throw error;
        }
        
        Logger.warn(`Failed to send message, retrying (${attempts}/${maxAttempts})`);
        await delay(2000); // Wait 2 seconds before retry
      }
    }
  }

  /**
   * Sanitize phone number
   */
  private sanitizeNumber(number: string): string {
    return number.replace(/\D/g, '');
  }

  /**
   * Get marketing service instance
   */
  getMarketingService(): MarketingService {
    return this.marketingService;
  }

  /**
   * Get current bot status
   */
  getStatus(): {
    isReady: boolean;
    initialized: boolean;
    queueLength: number;
    marketingStats: any;
  } {
    return {
      isReady: this.isInitialized,
      initialized: this.isInitialized,
      queueLength: this.messageQueue.length,
      marketingStats: this.marketingService.getStats()
    };
  }

  /**
   * Stop the bot (alias for cleanup)
   */
  async stop(): Promise<void> {
    await this.cleanup();
  }

  /**
   * Cleanup resources
   */
  async cleanup(daysOld?: number): Promise<void> {
    try {
      this.stopMarketingCampaign();
      
      if (this.client) {
        await this.client.destroy();
      }

      // If daysOld is specified, clean old files
      if (daysOld && this.fileManager) {
        Logger.info(`🧹 Cleaning files older than ${daysOld} days...`);
        // You can implement file cleanup logic here if needed
      }
      
      Logger.info('🧹 Bot cleanup completed');
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      Logger.error(`Error during cleanup: ${errorMessage}`);
    }
  }
}