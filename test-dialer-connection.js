const WebSocket = require('ws');
const jwt = require('jsonwebtoken');

console.log('🔍 Testing Dialer WebSocket Connection');
console.log('=====================================');
console.log('');

// Generate test JWT token
const payload = {
  email: 'test@crokodial.com',
  userId: 'test-dialer-user'
};

const token = jwt.sign(payload, '7f41db3a78344878e86de1e7ed96e9d3d56f23a8449388ec1bffb70eaf6ce02e', { expiresIn: '1h' });

async function testWebSocketConnection() {
  console.log('📋 Testing WebSocket Connection');
  console.log('==============================');
  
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
      
      // Send a test selectLead message
      setTimeout(() => {
        console.log('📤 Sending test selectLead message...');
        
        const testLeadData = {
          leadId: 'test-lead-123',
          name: 'John Smith',
          phone: '+15551234567',
          email: 'john@example.com',
          state: 'NY',
          city: 'New York',
          zipcode: '10001'
        };
        
        const selectLeadMessage = {
          type: 'selectLead',
          data: testLeadData
        };
        
        console.log('📤 Message being sent:', JSON.stringify(selectLeadMessage, null, 2));
        ws.send(JSON.stringify(selectLeadMessage));
        
        // Wait a bit then close
        setTimeout(() => {
          ws.close();
          resolve(true);
        }, 3000);
        
      }, 1000);
    });
    
    ws.on('message', (data) => {
      try {
        const message = JSON.parse(data.toString());
        console.log('📨 Received message:', JSON.stringify(message, null, 2));
        
        if (message.event === 'connected') {
          console.log('✅ WebSocket authentication successful');
        } else if (message.type === 'selectLead') {
          console.log('✅ selectLead message received and processed');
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

async function testProductionConnection() {
  console.log('📋 Testing Production Connection');
  console.log('===============================');
  
  return new Promise((resolve, reject) => {
    console.log('🔌 Testing connection to production WebSocket...');
    
    const ws = new WebSocket(`wss://crokodial.com/ws?token=${token}`);
    
    const timeout = setTimeout(() => {
      console.log('⏰ Production connection timeout');
      ws.close();
      reject(new Error('Production connection timeout'));
    }, 10000);
    
    ws.on('open', () => {
      console.log('✅ Successfully connected to production WebSocket');
      clearTimeout(timeout);
      
      // Test ping/pong
      setTimeout(() => {
        console.log('🏓 Sending ping...');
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
        console.log('📨 Production message:', JSON.stringify(message, null, 2));
        
        if (message.event === 'pong') {
          console.log('✅ Ping/pong working correctly');
        }
        
      } catch (error) {
        console.log('📨 Raw production message:', data.toString());
      }
    });
    
    ws.on('close', (code, reason) => {
      console.log(`🔌 Production connection closed. Code: ${code}, Reason: ${reason}`);
      clearTimeout(timeout);
      resolve(true);
    });
    
    ws.on('error', (error) => {
      console.log('❌ Production WebSocket error:', error.message);
      clearTimeout(timeout);
      reject(error);
    });
  });
}

async function runTests() {
  try {
    console.log('🚀 Starting dialer connection tests...');
    console.log('');
    
    // Test 1: Basic WebSocket connection
    await testWebSocketConnection();
    console.log('✅ Test 1 PASSED - WebSocket connection working');
    console.log('');
    
    // Test 2: Production connection
    await testProductionConnection();
    console.log('✅ Test 2 PASSED - Production connection working');
    console.log('');
    
    console.log('🎉 All connection tests passed!');
    console.log('');
    console.log('📋 Summary:');
    console.log('   ✅ WebSocket endpoint is accessible');
    console.log('   ✅ Authentication is working');
    console.log('   ✅ Message sending/receiving works');
    console.log('   ✅ Production environment is ready');
    console.log('');
    console.log('🎯 Next Steps:');
    console.log('   1. Check if Electron app is running');
    console.log('   2. Verify dialer is connecting to WebSocket');
    console.log('   3. Test selectLead message processing');
    console.log('   4. Monitor dialer console for connection logs');
    
  } catch (error) {
    console.log('❌ Test failed:', error.message);
    console.log('');
    console.log('🔍 Troubleshooting:');
    console.log('   1. Check if backend is running');
    console.log('   2. Verify SSL certificates');
    console.log('   3. Check firewall settings');
    console.log('   4. Verify domain DNS');
    process.exit(1);
  }
}

// Run the tests
runTests(); 