/// <reference types="node" />

/**
 * Basic interfaces for WhatsApp Web.js components
 */
export interface Message {
  from: string;
  to: string;
  body: string;
  timestamp: number;
  type: string;
  author?: string;
}

export interface Contact {
  id: string;
  name?: string;
  pushname?: string;
  number: string;
  isBusiness: boolean;
  isGroup: boolean;
}

/**
 * Logger utility with different log levels
 */
export class Logger {
  private static formatMessage(level: string, message: string): string {
    const timestamp = new Date().toISOString();
    return `[${timestamp}] ${level.toUpperCase()}: ${message}`;
  }

  static info(message: string): void {
    console.log(this.formatMessage('info', message));
  }

  static error(message: string, error?: any): void {
    console.error(this.formatMessage('error', message));
    if (error) {
      console.error(error);
    }
  }

  static warn(message: string): void {
    console.warn(this.formatMessage('warn', message));
  }

  static debug(message: string): void {
    // Debug logging - can be enabled via environment variable
    console.log(this.formatMessage('debug', message));
  }
}

/**
 * Rate limiter to prevent spam
 */
export class RateLimiter {
  private requests: Map<string, number[]> = new Map();

  constructor(
    private maxRequestsPerMinute: number = 30,
    private maxRequestsPerHour: number = 1000
  ) {}

  canMakeRequest(userId: string): boolean {
    const now = Date.now();
    const userRequests = this.requests.get(userId) || [];

    // Clean old requests (older than 1 hour)
    const validRequests = userRequests.filter(time => now - time < 60 * 60 * 1000);

    // Check hourly limit
    if (validRequests.length >= this.maxRequestsPerHour) {
      return false;
    }

    // Check per-minute limit
    const recentRequests = validRequests.filter(time => now - time < 60 * 1000);
    if (recentRequests.length >= this.maxRequestsPerMinute) {
      return false;
    }

    // Add current request
    validRequests.push(now);
    this.requests.set(userId, validRequests);

    return true;
  }

  getRemainingRequests(userId: string): { perMinute: number; perHour: number } {
    const now = Date.now();
    const userRequests = this.requests.get(userId) || [];

    const recentRequests = userRequests.filter(time => now - time < 60 * 1000);
    const hourlyRequests = userRequests.filter(time => now - time < 60 * 60 * 1000);

    return {
      perMinute: Math.max(0, this.maxRequestsPerMinute - recentRequests.length),
      perHour: Math.max(0, this.maxRequestsPerHour - hourlyRequests.length),
    };
  }
}

/**
 * Message formatter utility
 */
export class MessageFormatter {
  static formatUserInfo(contact: Contact): string {
    return `
👤 *User Information:*
• Name: ${contact.name || contact.pushname || 'Unknown'}
• Number: ${contact.number}
• Is Business: ${contact.isBusiness ? 'Yes' : 'No'}
• Is Group: ${contact.isGroup ? 'Yes' : 'No'}
    `.trim();
  }

  static formatTime(): string {
    const now = new Date();
    return `🕐 Current time: ${now.toLocaleString()}`;
  }

  static formatError(error: string): string {
    return `❌ Error: ${error}`;
  }

  static formatSuccess(message: string): string {
    return `✅ ${message}`;
  }

  static formatBotStatus(uptime: number, messagesProcessed: number): string {
    const uptimeStr = this.formatUptime(uptime);
    return `
🤖 *Bot Status:*
• Status: Online ✅
• Uptime: ${uptimeStr}
• Messages Processed: ${messagesProcessed}
• Last Updated: ${new Date().toLocaleString()}
    `.trim();
  }

  private static formatUptime(uptime: number): string {
    const days = Math.floor(uptime / (24 * 60 * 60 * 1000));
    const hours = Math.floor((uptime % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
    const minutes = Math.floor((uptime % (60 * 60 * 1000)) / (60 * 1000));

    if (days > 0) {
      return `${days}d ${hours}h ${minutes}m`;
    } else if (hours > 0) {
      return `${hours}h ${minutes}m`;
    } else {
      return `${minutes}m`;
    }
  }
}

/**
 * Async delay utility
 */
export const delay = (ms: number): Promise<void> => {
  return new Promise(resolve => setTimeout(resolve, ms));
};

/**
 * Sanitize phone number
 */
export const sanitizePhoneNumber = (phone: string): string => {
  return phone.replace(/\D/g, '');
};

/**
 * Check if message is from group
 */
export const isGroupMessage = (message: Message): boolean => {
  return message.from.includes('@g.us');
};

/**
 * Extract command and arguments from message
 */
export const parseCommand = (message: string): { command: string; args: string[] } => {
  const trimmed = message.trim();
  if (!trimmed.startsWith('/')) {
    return { command: '', args: [] };
  }

  const parts = trimmed.slice(1).split(' ');
  const command = parts[0].toLowerCase();
  const args = parts.slice(1);

  return { command, args };
};

/**
 * Validate if string is a valid phone number
 */
export const isValidPhoneNumber = (phone: string): boolean => {
  const sanitized = sanitizePhoneNumber(phone);
  return /^\d{10,15}$/.test(sanitized);
};
