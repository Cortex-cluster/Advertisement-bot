// DEPRECATED: This file has been moved to src/main.ts
// 
// Please use the new optimized project structure:
//
// Development mode:  npm run dev
// Production mode:   npm start
// Build project:     npm run build
//
// The main entry point is now: src/main.ts

import { main } from './dist/main';

// For backward compatibility, run the new main function
if (require.main === module) {
  console.log('⚠️  Using deprecated entry point. Please use: npm run dev');
  console.log('� New optimized structure is in src/ directory');
  main().catch(console.error);
}
