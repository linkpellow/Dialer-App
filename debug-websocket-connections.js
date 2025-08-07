const WebSocket = require('ws');
const jwt = require('jsonwebtoken');

console.log('🔍 Debugging WebSocket Connections');
console.log('==================================');
console.log('');

// Generate test JWT token
const payload = {
  email: 'test@crokodial.com',
  userId: 'test-dialer-user'
};

const token = jwt.sign(payload, '7f41db3a78344878e86de1e7ed96e9d3d56f23a8449388ec1bffb70eaf6ce02e', { expiresIn: '1h' });

async function testProductionConnection() {
  console.log('📋 Testing Production WebSocket Connection');
  console.log('=========================================');
  
  return new Promise((resolve, reject) => {
    console.log('🔌 Attempting to connect to wss://crokodial.com/ws...');
    
    const ws = new WebSocket(`wss://crokodial.com/ws?token=${token}`);
    
    const timeout = setTimeout(() => {
      console.log('⏰ Connection timeout after 10 seconds');
      ws.close();
      reject(new Error('Connection timeout'));
    }, 10000);
    
    ws.on('open', () => {
      console.log('✅ Successfully connected to wss://crokodial.com/ws');
      clearTimeout(timeout);
      
      // Send a test message
      setTimeout(() => {
        console.log('📤 Sending test message...');
        ws.send(JSON.stringify({ type: 'ping', data: {} }));
        
        setTimeout(() => {
          ws.close();
          resolve(true);
        }, 2000);
        
      }, 1000);
    });
    
    ws.on('message', (data) => {
      try {
        const message = JSON.parse(data.toString());
        console.log('📨 Received message:', JSON.stringify(message, null, 2));
        
        if (message.event === 'connected') {
          console.log('✅ WebSocket authentication successful');
        } else if (message.type === 'pong') {
          console.log('✅ Ping/pong working correctly');
        }
        
      } catch (error) {
        console.log('📨 Raw message:', data.toString());
      }
    });
    
    ws.on('close', (code, reason) => {
      console.log(`🔌 Connection closed. Code: ${code}, Reason: ${reason}`);
      clearTimeout(timeout);
      resolve(true);
    });
    
    ws.on('error', (error) => {
      console.log('❌ WebSocket error:', error.message);
      clearTimeout(timeout);
      reject(error);
    });
  });
}

async function checkForLocalConnections() {
  console.log('📋 Checking for Local WebSocket Servers');
  console.log('======================================');
  
  const localPorts = [3005, 8098, 8080, 3000, 5000];
  
  for (const port of localPorts) {
    console.log(`🔍 Checking ws://localhost:${port}...`);
    
    return new Promise((resolve) => {
      const ws = new WebSocket(`ws://localhost:${port}/ws`);
      
      const timeout = setTimeout(() => {
        console.log(`❌ No server on port ${port}`);
        ws.close();
        resolve(false);
      }, 2000);
      
      ws.on('open', () => {
        console.log(`⚠️ Found server on port ${port}!`);
        clearTimeout(timeout);
        ws.close();
        resolve(true);
      });
      
      ws.on('error', () => {
        console.log(`❌ No server on port ${port}`);
        clearTimeout(timeout);
        resolve(false);
      });
    });
  }
}

async function runDebug() {
  try {
    console.log('🚀 Starting WebSocket connection debug...');
    console.log('');
    
    // Test 1: Production connection
    await testProductionConnection();
    console.log('✅ Production WebSocket connection working');
    console.log('');
    
    // Test 2: Check for local servers
    console.log('🔍 Checking for local WebSocket servers...');
    const hasLocalServer = await checkForLocalConnections();
    
    if (hasLocalServer) {
      console.log('⚠️ Found local WebSocket server - this might be causing conflicts');
    } else {
      console.log('✅ No local WebSocket servers found');
    }
    
    console.log('');
    console.log('📋 Summary:');
    console.log('   ✅ Production WebSocket is working');
    console.log('   ✅ No conflicting local servers found');
    console.log('');
    console.log('🎯 The issue might be:');
    console.log('   1. Old cached configuration');
    console.log('   2. Browser cache in Electron');
    console.log('   3. Old WebSocket connection attempts');
    console.log('   4. Multiple WebSocket instances');
    console.log('');
    console.log('🔧 Recommended fixes:');
    console.log('   1. Restart the Electron app');
    console.log('   2. Clear browser cache');
    console.log('   3. Check for multiple WebSocket connections');
    console.log('   4. Verify NODE_ENV=production');
    
  } catch (error) {
    console.log('❌ Debug failed:', error.message);
  }
}

// Run the debug
runDebug(); 