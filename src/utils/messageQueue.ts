/**
 * Enhanced Message Queue System for WhatsApp Bot
 * Handles message queuing, scheduling, and batch processing
 */

interface QueuedMessage {
  id: string;
  chatId: string;
  message: string;
  priority: 'high' | 'normal' | 'low';
  scheduledAt?: Date;
  retryCount: number;
  maxRetries: number;
  createdAt: Date;
}

export class MessageQueue {
  private queue: QueuedMessage[] = [];
  private processing: boolean = false;
  private processingInterval: any = null;

  constructor(
    private processDelay: number = 1000,
    private maxRetries: number = 3
  ) {}

  /**
   * Add message to queue
   */
  enqueue(
    chatId: string,
    message: string,
    priority: 'high' | 'normal' | 'low' = 'normal',
    scheduledAt?: Date
  ): string {
    const id = this.generateId();
    const queuedMessage: QueuedMessage = {
      id,
      chatId,
      message,
      priority,
      scheduledAt,
      retryCount: 0,
      maxRetries: this.maxRetries,
      createdAt: new Date(),
    };

    // Insert based on priority
    if (priority === 'high') {
      this.queue.unshift(queuedMessage);
    } else {
      this.queue.push(queuedMessage);
    }

    return id;
  }

  /**
   * Start processing queue
   */
  start(processingCallback: (message: QueuedMessage) => Promise<boolean>): void {
    if (this.processing) return;

    this.processing = true;
    this.processingInterval = setInterval(async () => {
      if (this.queue.length === 0) return;

      // Get next message to process
      const message = this.getNextMessage();
      if (!message) return;

      try {
        const success = await processingCallback(message);
        
        if (success) {
          this.removeMessage(message.id);
        } else {
          this.handleFailure(message);
        }
      } catch (error) {
        console.error('Error processing message:', error);
        this.handleFailure(message);
      }
    }, this.processDelay);
  }

  /**
   * Stop processing queue
   */
  stop(): void {
    this.processing = false;
    if (this.processingInterval) {
      clearInterval(this.processingInterval);
      this.processingInterval = null;
    }
  }

  /**
   * Get next message to process
   */
  private getNextMessage(): QueuedMessage | null {
    const now = new Date();
    
    // Find first message that's ready to be sent
    for (const message of this.queue) {
      if (!message.scheduledAt || message.scheduledAt <= now) {
        return message;
      }
    }

    return null;
  }

  /**
   * Handle message processing failure
   */
  private handleFailure(message: QueuedMessage): void {
    message.retryCount++;

    if (message.retryCount >= message.maxRetries) {
      console.error(`Message ${message.id} failed after ${message.maxRetries} retries`);
      this.removeMessage(message.id);
    } else {
      // Schedule retry with exponential backoff
      const delayMs = Math.pow(2, message.retryCount) * 1000;
      message.scheduledAt = new Date(Date.now() + delayMs);
    }
  }

  /**
   * Remove message from queue
   */
  private removeMessage(id: string): void {
    this.queue = this.queue.filter(msg => msg.id !== id);
  }

  /**
   * Generate unique message ID
   */
  private generateId(): string {
    return `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get queue statistics
   */
  getStats(): {
    totalMessages: number;
    pendingMessages: number;
    highPriorityMessages: number;
    scheduledMessages: number;
  } {
    const now = new Date();
    
    return {
      totalMessages: this.queue.length,
      pendingMessages: this.queue.filter(msg => !msg.scheduledAt || msg.scheduledAt <= now).length,
      highPriorityMessages: this.queue.filter(msg => msg.priority === 'high').length,
      scheduledMessages: this.queue.filter(msg => msg.scheduledAt && msg.scheduledAt > now).length,
    };
  }

  /**
   * Clear all messages
   */
  clear(): void {
    this.queue = [];
  }

  /**
   * Get queue length
   */
  get length(): number {
    return this.queue.length;
  }

  /**
   * Remove specific message by ID
   */
  remove(id: string): boolean {
    const initialLength = this.queue.length;
    this.removeMessage(id);
    return this.queue.length < initialLength;
  }

  /**
   * Schedule message for specific time
   */
  schedule(
    chatId: string,
    message: string,
    scheduledAt: Date,
    priority: 'high' | 'normal' | 'low' = 'normal'
  ): string {
    return this.enqueue(chatId, message, priority, scheduledAt);
  }
}
