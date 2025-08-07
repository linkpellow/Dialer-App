const WebSocket = require('ws');
const jwt = require('jsonwebtoken');

console.log('🔍 Testing Dialer UI Updates');
console.log('=============================');
console.log('');

// Generate test JWT token
const payload = {
  email: 'test@crokodial.com',
  userId: 'test-dialer-user'
};

const token = jwt.sign(payload, '7f41db3a78344878e86de1e7ed96e9d3d56f23a8449388ec1bffb70eaf6ce02e', { expiresIn: '1h' });

async function testDialerUI() {
  console.log('📋 Step 1: Check if dialer is running');
  console.log('=====================================');
  
  // Check if Electron app is running
  const { exec } = require('child_process');
  
  exec('ps aux | grep -E "(electron|Crokodial)" | grep -v grep', (error, stdout, stderr) => {
    if (stdout) {
      console.log('✅ Electron app is running');
      console.log('Processes found:');
      console.log(stdout);
    } else {
      console.log('❌ Electron app is NOT running');
      console.log('Please start the dialer with: NODE_ENV=production npx electron .');
      return;
    }
  });
  
  console.log('');
  console.log('📋 Step 2: Send test message to dialer');
  console.log('=======================================');
  
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(`wss://crokodial.com/ws?token=${token}`);
    
    const timeout = setTimeout(() => {
      console.log('⏰ Connection timeout');
      ws.close();
      reject(new Error('Connection timeout'));
    }, 10000);
    
    ws.on('open', () => {
      console.log('✅ Connected to WebSocket server');
      
      setTimeout(() => {
        console.log('');
        console.log('📤 Sending test message to dialer...');
        
        const testMessage = {
          type: 'selectLead',
          data: {
            leadId: 'test-lead-123',
            name: 'TEST LEAD NAME',
            phone: '5551234567',
            email: 'test@example.com',
            state: 'CA',
            city: 'Test City',
            zipcode: '12345'
          }
        };
        
        console.log('📤 Message being sent:');
        console.log(JSON.stringify(testMessage, null, 2));
        console.log('');
        
        ws.send(JSON.stringify(testMessage));
        
        console.log('📋 Step 3: Manual Verification Required');
        console.log('=======================================');
        console.log('');
        console.log('🔍 Please check the dialer window manually:');
        console.log('');
        console.log('1. Is the dialer window visible?');
        console.log('2. Is it showing the keypad tab?');
        console.log('3. Do you see "TEST LEAD NAME" displayed above the phone number?');
        console.log('4. Is the phone number showing "5551234567"?');
        console.log('');
        console.log('If you DON\'T see the name:');
        console.log('- Check if the dialer window is open');
        console.log('- Check if it\'s on the keypad tab');
        console.log('- Check the browser console for errors');
        console.log('- Try clicking on the keypad tab manually');
        console.log('');
        console.log('If you DO see the name:');
        console.log('- The integration is working correctly');
        console.log('- The issue might be with the CRM data format');
        console.log('');
        
        setTimeout(() => {
          ws.close();
          clearTimeout(timeout);
          resolve(true);
        }, 5000);
        
      }, 2000);
    });
    
    ws.on('message', (data) => {
      try {
        const message = JSON.parse(data.toString());
        console.log('📨 Dialer response:', JSON.stringify(message, null, 2));
        
        if (message.type === 'selectLead') {
          console.log('✅ Dialer received selectLead message');
          console.log('🔍 Name field present:', !!message.data.name);
          console.log('🔍 Name value:', message.data.name);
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

async function runTest() {
  try {
    console.log('🚀 Starting dialer UI test...');
    console.log('');
    
    await testDialerUI();
    
    console.log('');
    console.log('📋 SUMMARY:');
    console.log('===========');
    console.log('');
    console.log('If the name is NOT showing in the dialer:');
    console.log('1. Check if dialer window is open and visible');
    console.log('2. Check if it\'s on the keypad tab');
    console.log('3. Check browser console for JavaScript errors');
    console.log('4. Try restarting the dialer app');
    console.log('');
    console.log('If the name IS showing:');
    console.log('1. The integration is working correctly');
    console.log('2. The issue is with the CRM data format');
    console.log('3. Check if CRM is sending the correct field names');
    console.log('');
    
  } catch (error) {
    console.log('❌ Test failed:', error.message);
  }
}

// Run the test
runTest(); 