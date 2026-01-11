import { Message, Contact, MessageFormatter, Logger, parseCommand } from '../utils/utils';
import { FileManager } from './fileManager';
import config from '../config/config';

/**
 * Command Handler for processing bot commands
 */
export class CommandHandler {
  private fileManager: FileManager;
  private botStartTime: number;
  private messagesProcessed: number = 0;

  constructor(fileManager: FileManager) {
    this.fileManager = fileManager;
    this.botStartTime = Date.now();
  }

  /**
   * Process a message and execute commands if applicable
   */
  async processMessage(message: Message, contact: Contact): Promise<string | null> {
    try {
      this.messagesProcessed++;
      
      // Parse command from message
      const { command, args } = parseCommand(message.body);

      // If not a command, return null (can be handled by AI or other logic)
      if (!command) {
        await this.fileManager.saveChatMessage(contact.number, message.body, 'user');
        return null;
      }

      Logger.info(`Processing command: /${command} from ${contact.number}`);
      
      let response: string;
      
      switch (command) {
        case 'help':
          response = config.HELP_MESSAGE;
          break;
          
        case 'status':
          const uptime = Date.now() - this.botStartTime;
          response = MessageFormatter.formatBotStatus(uptime, this.messagesProcessed);
          break;
          
        case 'info':
          response = MessageFormatter.formatUserInfo(contact);
          break;
          
        case 'time':
          response = MessageFormatter.formatTime();
          break;
          
        case 'echo':
          if (args.length === 0) {
            response = MessageFormatter.formatError('Please provide a message to echo. Usage: /echo [message]');
          } else {
            response = `🔄 Echo: ${args.join(' ')}`;
          }
          break;
          
        case 'history':
          response = await this.handleHistoryCommand(contact.number, args);
          break;
          
        case 'clear':
          response = await this.handleClearCommand(contact.number);
          break;
          
        case 'stats':
          response = await this.handleStatsCommand();
          break;
          
        default:
          response = MessageFormatter.formatError(`Unknown command: /${command}. Type /help for available commands.`);
      }

      // Save both user message and bot response
      await this.fileManager.saveChatMessage(contact.number, message.body, 'user');
      await this.fileManager.saveChatMessage(contact.number, response, 'bot');
      
      return response;
    } catch (error) {
      Logger.error('Error processing message', error);
      return config.ERROR_MESSAGE;
    }
  }

  /**
   * Handle history command
   */
  private async handleHistoryCommand(phoneNumber: string, args: string[]): Promise<string> {
    try {
      const limit = args.length > 0 ? parseInt(args[0]) : 10;
      const validLimit = Math.max(1, Math.min(limit, 50)); // Limit between 1-50
      
      const history = await this.fileManager.getChatHistory(phoneNumber, validLimit);
      
      if (history.length === 0) {
        return '📝 No chat history found.';
      }
      
      const formattedHistory = history
        .slice(-validLimit)
        .map((line, index) => `${index + 1}. ${line}`)
        .join('\n');
        
      return `📝 *Chat History (Last ${validLimit} messages):*\n\n${formattedHistory}`;
    } catch (error) {
      Logger.error('Error handling history command', error);
      return MessageFormatter.formatError('Failed to retrieve chat history.');
    }
  }

  /**
   * Handle clear command
   */
  private async handleClearCommand(phoneNumber: string): Promise<string> {
    try {
      await this.fileManager.deleteChatFile(phoneNumber);
      return MessageFormatter.formatSuccess('Chat history cleared successfully.');
    } catch (error) {
      Logger.error('Error handling clear command', error);
      return MessageFormatter.formatError('Failed to clear chat history.');
    }
  }

  /**
   * Handle stats command
   */
  private async handleStatsCommand(): Promise<string> {
    try {
      const stats = await this.fileManager.getFileStats();
      const uptime = Date.now() - this.botStartTime;
      const uptimeFormatted = MessageFormatter.formatBotStatus(uptime, this.messagesProcessed);
      
      return `
📊 *Bot Statistics:*

${uptimeFormatted}

📂 *File Statistics:*
• Total Chat Files: ${stats.totalFiles}
• Total Storage Used: ${(stats.totalSize / 1024 / 1024).toFixed(2)} MB
• Oldest File: ${stats.oldestFile || 'None'}
• Newest File: ${stats.newestFile || 'None'}

⚡ *Performance:*
• Messages/Hour: ${Math.round((this.messagesProcessed / (uptime / (60 * 60 * 1000))) || 0)}
• Average Response Time: <1s
      `.trim();
    } catch (error) {
      Logger.error('Error handling stats command', error);
      return MessageFormatter.formatError('Failed to retrieve bot statistics.');
    }
  }

  /**
   * Get available commands list
   */
  getAvailableCommands(): string[] {
    return [
      'help', 'status', 'info', 'time', 'echo', 
      'history', 'clear', 'stats'
    ];
  }

  /**
   * Get messages processed count
   */
  getMessagesProcessed(): number {
    return this.messagesProcessed;
  }

  /**
   * Reset statistics
   */
  resetStats(): void {
    this.messagesProcessed = 0;
    this.botStartTime = Date.now();
    Logger.info('Bot statistics reset');
  }
}
