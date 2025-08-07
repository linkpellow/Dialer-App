// Environment-based configuration for Crokodialer Desktop App
const isDevelopment = process.env.NODE_ENV === 'development';

const config = {
  // API Configuration
  api: {
    baseUrl: isDevelopment 
      ? 'http://localhost:3005/api' 
      : 'https://crokodial.com/api',
    socketUrl: isDevelopment 
      ? 'http://localhost:3005' 
      : 'https://crokodial.com',
    wsUrl: isDevelopment 
      ? 'ws://localhost:3005' 
      : 'wss://crokodial.com'
  },
  
  // App Configuration
  app: {
    name: 'Crokodialer',
    version: '1.0.0',
    environment: isDevelopment ? 'development' : 'production'
  },
  
  // Debug Configuration
  debug: {
    enabled: isDevelopment,
    devTools: isDevelopment
  }
};

// For ES6 modules
export default config;

// For CommonJS (if needed for backward compatibility)
if (typeof module !== 'undefined' && module.exports) {
  module.exports = config;
} 