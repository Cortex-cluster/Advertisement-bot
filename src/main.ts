/// <reference types="node" />
import { WhatsAppBot } from './bot/whatsappBot';
import { Logger } from './utils/utils';

// Define Node.js globals for better compatibility
declare const process: any;
declare const require: any;
declare const module: any;

/**
 * Main entry point for WhatsApp Marketing Bot
 */
async function main(): Promise<void> {
  let bot: WhatsAppBot | null = null;

  try {
    Logger.info('🚀 Initializing WhatsApp Marketing Bot with AI...');
    
    // Create bot instance
    bot = new WhatsAppBot();

    // Handle graceful shutdown
    const shutdown = async (signal: string): Promise<void> => {
      Logger.info(`\n📡 Received ${signal}, shutting down gracefully...`);
      if (bot) {
        await bot.stop();
      }
      if (typeof process !== 'undefined') {
        process.exit(0);
      }
    };

    // Register shutdown handlers if process is available
    if (typeof process !== 'undefined') {
      process.on('SIGINT', () => shutdown('SIGINT'));
      process.on('SIGTERM', () => shutdown('SIGTERM'));
      process.on('SIGUSR2', () => shutdown('SIGUSR2')); // For nodemon

      // Handle uncaught exceptions
      process.on('uncaughtException', (error: Error) => {
        Logger.error('Uncaught Exception', error);
        if (bot) {
          bot.stop().finally(() => process.exit(1));
        } else {
          process.exit(1);
        }
      });

      // Handle unhandled promise rejections
      process.on('unhandledRejection', (reason: any) => {
        Logger.error('Unhandled Promise Rejection', reason);
      });
    }

    // Start the bot
    await bot.start();

    // Schedule periodic status reports (every 30 minutes)
    setInterval(async () => {
      try {
        const status = bot?.getStatus();
        if (status) {
          Logger.info(`📊 Bot Status - Ready: ${status.isReady}, Marketing: ${JSON.stringify(status.marketingStats)}`);
        }
      } catch (error) {
        Logger.error('Error getting bot status', error);
      }
    }, 30 * 60 * 1000);

    // Schedule periodic cleanup (every 24 hours)
    setInterval(async () => {
      try {
        Logger.info('Running scheduled cleanup...');
        await bot?.cleanup(30); // Clean files older than 30 days
      } catch (error) {
        Logger.error('Error during scheduled cleanup', error);
      }
    }, 24 * 60 * 60 * 1000);

    Logger.info('✅ WhatsApp Marketing Bot is running! Features:');
    Logger.info('🎯 Automated marketing campaign to target numbers');
    Logger.info('🤖 AI-powered customer responses using Gemini');
    Logger.info('📊 Comprehensive chat history and analytics');
    Logger.info('🔄 Multiple API key rotation for high volume');
    Logger.info('Press Ctrl+C to stop.');

    // Keep the process alive
    if (typeof process !== 'undefined' && process.stdin) {
      process.stdin.resume();
    }

  } catch (error) {
    Logger.error('❌ Failed to start WhatsApp Marketing Bot', error);
    if (bot) {
      await bot.stop();
    }
    if (typeof process !== 'undefined') {
      process.exit(1);
    }
  }
}

/**
 * Start the application
 */
if (typeof require !== 'undefined' && typeof module !== 'undefined' && require.main === module) {
  main().catch((error: Error) => {
    Logger.error('Fatal error in main', error);
    if (typeof process !== 'undefined') {
      process.exit(1);
    }
  });
}

export { main };
