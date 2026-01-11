/// <reference types="node" />

// Simple test to check WhatsApp Web.js import
const { Client, LocalAuth } = require('whatsapp-web.js');

console.log('✅ WhatsApp Web.js imported successfully');
console.log('Client:', typeof Client);
console.log('LocalAuth:', typeof LocalAuth);

// Test client creation
try {
  const testClient = new Client({
    authStrategy: new LocalAuth({
      dataPath: './test-session'
    })
  });
  console.log('✅ Client created successfully');
  console.log('Client methods:', Object.getOwnPropertyNames(Object.getPrototypeOf(testClient)));
} catch (error) {
  console.error('❌ Error creating client:', error);
}
