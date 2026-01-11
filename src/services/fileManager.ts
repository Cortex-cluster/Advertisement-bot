/// <reference types="node" />
import * as fs from 'fs';
import * as path from 'path';
import { Logger } from '../utils/utils';

/**
 * File Manager for handling chat files and bot data
 */
export class FileManager {
  private chatFilesDir: string;

  constructor(chatFilesDir: string = './chat_files') {
    this.chatFilesDir = chatFilesDir;
    this.ensureDirectoryExists(this.chatFilesDir);
  }

  /**
   * Ensure directory exists, create if not
   */
  private ensureDirectoryExists(dirPath: string): void {
    try {
      if (!fs.existsSync(dirPath)) {
        fs.mkdirSync(dirPath, { recursive: true });
        Logger.info(`Created directory: ${dirPath}`);
      }
    } catch (error) {
      Logger.error(`Failed to create directory ${dirPath}`, error);
      throw error;
    }
  }

  /**
   * Save chat message to file
   */
  async saveChatMessage(phoneNumber: string, message: string, sender: 'user' | 'bot'): Promise<void> {
    try {
      const sanitizedNumber = phoneNumber.replace(/\D/g, '');
      const filePath = path.join(this.chatFilesDir, `${sanitizedNumber}.txt`);
      const timestamp = new Date().toISOString();
      const logEntry = `[${timestamp}] ${sender.toUpperCase()}: ${message}\n`;

      await fs.promises.appendFile(filePath, logEntry, 'utf8');
      Logger.debug(`Saved message to ${filePath}`);
    } catch (error) {
      Logger.error(`Failed to save chat message for ${phoneNumber}`, error);
      throw error;
    }
  }

  /**
   * Get chat history for a phone number
   */
  async getChatHistory(phoneNumber: string, limit: number = 50): Promise<string[]> {
    try {
      const sanitizedNumber = phoneNumber.replace(/\D/g, '');
      const filePath = path.join(this.chatFilesDir, `${sanitizedNumber}.txt`);

      if (!fs.existsSync(filePath)) {
        return [];
      }

      const content = await fs.promises.readFile(filePath, 'utf8');
      const lines = content.trim().split('\n').filter((line: string) => line.length > 0);
      
      return lines.slice(-limit);
    } catch (error) {
      Logger.error(`Failed to get chat history for ${phoneNumber}`, error);
      return [];
    }
  }

  /**
   * Save session data
   */
  async saveSessionData(sessionPath: string, data: any): Promise<void> {
    try {
      const jsonData = JSON.stringify(data, null, 2);
      await fs.promises.writeFile(sessionPath, jsonData, 'utf8');
      Logger.info(`Session data saved to ${sessionPath}`);
    } catch (error) {
      Logger.error(`Failed to save session data to ${sessionPath}`, error);
      throw error;
    }
  }

  /**
   * Load session data
   */
  async loadSessionData(sessionPath: string): Promise<any | null> {
    try {
      if (!fs.existsSync(sessionPath)) {
        return null;
      }

      const content = await fs.promises.readFile(sessionPath, 'utf8');
      const data = JSON.parse(content);
      Logger.info(`Session data loaded from ${sessionPath}`);
      return data;
    } catch (error) {
      Logger.error(`Failed to load session data from ${sessionPath}`, error);
      return null;
    }
  }

  /**
   * Get all chat files
   */
  async getAllChatFiles(): Promise<string[]> {
    try {
      const files = await fs.promises.readdir(this.chatFilesDir);
      return files.filter((file: string) => file.endsWith('.txt'));
    } catch (error) {
      Logger.error(`Failed to get chat files from ${this.chatFilesDir}`, error);
      return [];
    }
  }

  /**
   * Delete chat file
   */
  async deleteChatFile(phoneNumber: string): Promise<void> {
    try {
      const sanitizedNumber = phoneNumber.replace(/\D/g, '');
      const filePath = path.join(this.chatFilesDir, `${sanitizedNumber}.txt`);

      if (fs.existsSync(filePath)) {
        await fs.promises.unlink(filePath);
        Logger.info(`Deleted chat file for ${phoneNumber}`);
      }
    } catch (error) {
      Logger.error(`Failed to delete chat file for ${phoneNumber}`, error);
      throw error;
    }
  }

  /**
   * Get file stats
   */
  async getFileStats(): Promise<{ totalFiles: number; totalSize: number; oldestFile: string; newestFile: string }> {
    try {
      const files = await this.getAllChatFiles();
      let totalSize = 0;
      let oldestTime = Date.now();
      let newestTime = 0;
      let oldestFile = '';
      let newestFile = '';

      for (const file of files) {
        const filePath = path.join(this.chatFilesDir, file);
        const stats = await fs.promises.stat(filePath);
        
        totalSize += stats.size;
        
        if (stats.mtime.getTime() < oldestTime) {
          oldestTime = stats.mtime.getTime();
          oldestFile = file;
        }
        
        if (stats.mtime.getTime() > newestTime) {
          newestTime = stats.mtime.getTime();
          newestFile = file;
        }
      }

      return {
        totalFiles: files.length,
        totalSize,
        oldestFile,
        newestFile,
      };
    } catch (error) {
      Logger.error('Failed to get file stats', error);
      return { totalFiles: 0, totalSize: 0, oldestFile: '', newestFile: '' };
    }
  }

  /**
   * Clean old chat files (older than specified days)
   */
  async cleanOldFiles(daysOld: number = 30): Promise<number> {
    try {
      const files = await this.getAllChatFiles();
      const cutoffTime = Date.now() - (daysOld * 24 * 60 * 60 * 1000);
      let deletedCount = 0;

      for (const file of files) {
        const filePath = path.join(this.chatFilesDir, file);
        const stats = await fs.promises.stat(filePath);
        
        if (stats.mtime.getTime() < cutoffTime) {
          await fs.promises.unlink(filePath);
          deletedCount++;
        }
      }

      Logger.info(`Cleaned ${deletedCount} old chat files`);
      return deletedCount;
    } catch (error) {
      Logger.error('Failed to clean old files', error);
      return 0;
    }
  }
}
