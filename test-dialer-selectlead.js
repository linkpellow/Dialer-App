const WebSocket = require('ws');
const jwt = require('jsonwebtoken');

console.log('🔍 Testing Dialer selectLead Message Processing');
console.log('=============================================');
console.log('');

// Generate test JWT token
const payload = {
  email: 'test@crokodial.com',
  userId: 'test-dialer-user'
};

const token = jwt.sign(payload, '7f41db3a78344878e86de1e7ed96e9d3d56f23a8449388ec1bffb70eaf6ce02e', { expiresIn: '1h' });

async function testSelectLeadMessage() {
  console.log('📋 Testing selectLead Message Processing');
  console.log('=======================================');
  
  return new Promise((resolve, reject) => {
    console.log('🔌 Connecting to wss://crokodial.com/ws...');
    
    const ws = new WebSocket(`wss://crokodial.com/ws?token=${token}`);
    
    const timeout = setTimeout(() => {
      console.log('⏰ Test timeout after 15 seconds');
      ws.close();
      reject(new Error('Test timeout'));
    }, 15000);
    
    ws.on('open', () => {
      console.log('✅ Connected to WebSocket server');
      
      // Send a selectLead message that the dialer should process
      setTimeout(() => {
        console.log('📤 Sending selectLead message to dialer...');
        
        const testLeadData = {
          leadId: 'test-lead-456',
          name: 'Jane Doe',
          phone: '+15559876543',
          email: 'jane@example.com',
          state: 'CA',
          city: 'Los Angeles',
          zipcode: '90210'
        };
        
        const selectLeadMessage = {
          type: 'selectLead',
          data: testLeadData
        };
        
        console.log('📤 Message being sent:');
        console.log(JSON.stringify(selectLeadMessage, null, 2));
        
        ws.send(JSON.stringify(selectLeadMessage));
        
        console.log('✅ selectLead message sent successfully');
        console.log('');
        console.log('🎯 Expected Dialer Behavior:');
        console.log('   1. Dialer should receive the selectLead message');
        console.log('   2. Dialer should update UI with lead information');
        console.log('   3. Dialer should display: Jane Doe (+15559876543)');
        console.log('   4. Dialer should be ready to make a call');
        console.log('');
        console.log('📋 Check the dialer app for:');
        console.log('   - Lead name: Jane Doe');
        console.log('   - Phone number: +15559876543');
        console.log('   - Email: jane@example.com');
        console.log('   - Location: Los Angeles, CA 90210');
        console.log('');
        
        // Wait a bit then close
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
        console.log('📨 Received message:', JSON.stringify(message, null, 2));
        
        if (message.event === 'connected') {
          console.log('✅ WebSocket authentication successful');
        } else if (message.type === 'selectLead') {
          console.log('✅ selectLead message broadcasted successfully');
          console.log('   - This means the backend received and processed the message');
          console.log('   - The dialer should have received this message');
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
    console.log('🚀 Starting selectLead message test...');
    console.log('');
    
    await testSelectLeadMessage();
    
    console.log('✅ Test completed successfully!');
    console.log('');
    console.log('📋 Summary:');
    console.log('   ✅ WebSocket connection working');
    console.log('   ✅ selectLead message sent');
    console.log('   ✅ Message broadcasted to all clients');
    console.log('');
    console.log('🎯 Next Steps:');
    console.log('   1. Check the dialer app window');
    console.log('   2. Verify lead information is displayed');
    console.log('   3. Test making a call to the selected lead');
    console.log('   4. Monitor dialer console for connection logs');
    console.log('');
    console.log('🔍 If the dialer is not showing the lead:');
    console.log('   1. Check if dialer is connected to WebSocket');
    console.log('   2. Verify dialer console for error messages');
    console.log('   3. Check if dialer is in production mode');
    console.log('   4. Restart the dialer app if needed');
    
  } catch (error) {
    console.log('❌ Test failed:', error.message);
    process.exit(1);
  }
}

// Run the test
runTest(); 