import { Logger } from '../utils/utils';
import { FileManager } from './fileManager';

/**
 * Phone Number Management Service
 * Handles contact lists, blocked numbers, and admin users
 */

interface ContactInfo {
  number: string;
  name?: string;
  isBlocked: boolean;
  isAdmin: boolean;
  lastActivity: Date;
  messageCount: number;
  joinDate: Date;
}

export class PhoneNumberManager {
  private contacts: Map<string, ContactInfo> = new Map();
  private fileManager: FileManager;
  private contactsFile: string;

  constructor(fileManager: FileManager, contactsFile: string = './contacts.json') {
    this.fileManager = fileManager;
    this.contactsFile = contactsFile;
    this.loadContacts();
  }

  /**
   * Add or update contact information
   */
  async updateContact(
    number: string,
    name?: string,
    isAdmin: boolean = false
  ): Promise<void> {
    try {
      const sanitizedNumber = this.sanitizeNumber(number);
      const existing = this.contacts.get(sanitizedNumber);

      const contactInfo: ContactInfo = {
        number: sanitizedNumber,
        name: name || existing?.name,
        isBlocked: existing?.isBlocked || false,
        isAdmin: isAdmin || existing?.isAdmin || false,
        lastActivity: new Date(),
        messageCount: (existing?.messageCount || 0) + 1,
        joinDate: existing?.joinDate || new Date(),
      };

      this.contacts.set(sanitizedNumber, contactInfo);
      await this.saveContacts();

      Logger.info(`Contact updated: ${sanitizedNumber} (${name || 'unnamed'})`);
    } catch (error) {
      Logger.error('Error updating contact', error);
      throw error;
    }
  }

  /**
   * Block a phone number
   */
  async blockNumber(number: string, reason?: string): Promise<boolean> {
    try {
      const sanitizedNumber = this.sanitizeNumber(number);
      const contact = this.contacts.get(sanitizedNumber);

      if (contact) {
        contact.isBlocked = true;
        contact.lastActivity = new Date();
        await this.saveContacts();
        
        Logger.info(`Number blocked: ${sanitizedNumber} ${reason ? `(${reason})` : ''}`);
        return true;
      } else {
        // Create new blocked contact entry
        const newContact: ContactInfo = {
          number: sanitizedNumber,
          isBlocked: true,
          isAdmin: false,
          lastActivity: new Date(),
          messageCount: 0,
          joinDate: new Date(),
        };
        
        this.contacts.set(sanitizedNumber, newContact);
        await this.saveContacts();
        
        Logger.info(`New number blocked: ${sanitizedNumber} ${reason ? `(${reason})` : ''}`);
        return true;
      }
    } catch (error) {
      Logger.error('Error blocking number', error);
      return false;
    }
  }

  /**
   * Unblock a phone number
   */
  async unblockNumber(number: string): Promise<boolean> {
    try {
      const sanitizedNumber = this.sanitizeNumber(number);
      const contact = this.contacts.get(sanitizedNumber);

      if (contact && contact.isBlocked) {
        contact.isBlocked = false;
        contact.lastActivity = new Date();
        await this.saveContacts();
        
        Logger.info(`Number unblocked: ${sanitizedNumber}`);
        return true;
      }
      return false;
    } catch (error) {
      Logger.error('Error unblocking number', error);
      return false;
    }
  }

  /**
   * Check if number is blocked
   */
  isBlocked(number: string): boolean {
    const sanitizedNumber = this.sanitizeNumber(number);
    const contact = this.contacts.get(sanitizedNumber);
    return contact?.isBlocked || false;
  }

  /**
   * Check if number is admin
   */
  isAdmin(number: string): boolean {
    const sanitizedNumber = this.sanitizeNumber(number);
    const contact = this.contacts.get(sanitizedNumber);
    return contact?.isAdmin || false;
  }

  /**
   * Set admin status
   */
  async setAdmin(number: string, isAdmin: boolean): Promise<boolean> {
    try {
      const sanitizedNumber = this.sanitizeNumber(number);
      const contact = this.contacts.get(sanitizedNumber) || {
        number: sanitizedNumber,
        isBlocked: false,
        isAdmin: false,
        lastActivity: new Date(),
        messageCount: 0,
        joinDate: new Date(),
      };

      contact.isAdmin = isAdmin;
      contact.lastActivity = new Date();
      
      this.contacts.set(sanitizedNumber, contact);
      await this.saveContacts();
      
      Logger.info(`Admin status ${isAdmin ? 'granted' : 'removed'}: ${sanitizedNumber}`);
      return true;
    } catch (error) {
      Logger.error('Error setting admin status', error);
      return false;
    }
  }

  /**
   * Get contact information
   */
  getContact(number: string): ContactInfo | null {
    const sanitizedNumber = this.sanitizeNumber(number);
    return this.contacts.get(sanitizedNumber) || null;
  }

  /**
   * Get all contacts
   */
  getAllContacts(): ContactInfo[] {
    return Array.from(this.contacts.values());
  }

  /**
   * Get blocked contacts
   */
  getBlockedContacts(): ContactInfo[] {
    return this.getAllContacts().filter(contact => contact.isBlocked);
  }

  /**
   * Get admin contacts
   */
  getAdminContacts(): ContactInfo[] {
    return this.getAllContacts().filter(contact => contact.isAdmin);
  }

  /**
   * Get contact statistics
   */
  getStats(): {
    totalContacts: number;
    blockedContacts: number;
    adminContacts: number;
    activeToday: number;
    totalMessages: number;
  } {
    const contacts = this.getAllContacts();
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return {
      totalContacts: contacts.length,
      blockedContacts: contacts.filter(c => c.isBlocked).length,
      adminContacts: contacts.filter(c => c.isAdmin).length,
      activeToday: contacts.filter(c => c.lastActivity >= today).length,
      totalMessages: contacts.reduce((sum, c) => sum + c.messageCount, 0),
    };
  }

  /**
   * Search contacts
   */
  searchContacts(query: string): ContactInfo[] {
    const lowerQuery = query.toLowerCase();
    return this.getAllContacts().filter(contact => 
      contact.number.includes(query) ||
      (contact.name && contact.name.toLowerCase().includes(lowerQuery))
    );
  }

  /**
   * Clean inactive contacts (older than specified days)
   */
  async cleanInactiveContacts(daysInactive: number = 90): Promise<number> {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysInactive);

      const initialCount = this.contacts.size;
      
      for (const [number, contact] of this.contacts.entries()) {
        if (contact.lastActivity < cutoffDate && !contact.isAdmin) {
          this.contacts.delete(number);
        }
      }

      const deletedCount = initialCount - this.contacts.size;
      
      if (deletedCount > 0) {
        await this.saveContacts();
        Logger.info(`Cleaned ${deletedCount} inactive contacts`);
      }

      return deletedCount;
    } catch (error) {
      Logger.error('Error cleaning inactive contacts', error);
      return 0;
    }
  }

  /**
   * Load contacts from file
   */
  private async loadContacts(): Promise<void> {
    try {
      const data = await this.fileManager.loadSessionData(this.contactsFile);
      if (data && Array.isArray(data)) {
        for (const contact of data) {
          // Convert date strings back to Date objects
          contact.lastActivity = new Date(contact.lastActivity);
          contact.joinDate = new Date(contact.joinDate);
          this.contacts.set(contact.number, contact);
        }
        Logger.info(`Loaded ${this.contacts.size} contacts`);
      }
    } catch (error) {
      Logger.info('No existing contacts file found, starting fresh');
    }
  }

  /**
   * Save contacts to file
   */
  private async saveContacts(): Promise<void> {
    try {
      const contactsArray = Array.from(this.contacts.values());
      await this.fileManager.saveSessionData(this.contactsFile, contactsArray);
    } catch (error) {
      Logger.error('Error saving contacts', error);
      throw error;
    }
  }

  /**
   * Sanitize phone number
   */
  private sanitizeNumber(number: string): string {
    return number.replace(/\D/g, '');
  }

  /**
   * Export contacts to CSV format
   */
  exportToCsv(): string {
    const headers = 'Number,Name,Blocked,Admin,Last Activity,Message Count,Join Date\n';
    const rows = this.getAllContacts()
      .map(contact => [
        contact.number,
        contact.name || '',
        contact.isBlocked ? 'Yes' : 'No',
        contact.isAdmin ? 'Yes' : 'No',
        contact.lastActivity.toISOString(),
        contact.messageCount.toString(),
        contact.joinDate.toISOString()
      ].join(','))
      .join('\n');

    return headers + rows;
  }
}
