const WebSocket = require('ws');
const jwt = require('jsonwebtoken');

console.log('🧪 Testing Dialer Call Event Handling');
console.log('=====================================');
console.log('');

// Generate test JWT token
const payload = {
  email: 'test@crokodial.com',
  userId: 'test-dialer-user'
};

const token = jwt.sign(payload, '7f41db3a78344878e86de1e7ed96e9d3d56f23a8449388ec1bffb70eaf6ce02e', { expiresIn: '1h' });

// Test call events
const testCallEvents = [
  {
    name: 'initiateCall',
    data: {
      leadId: 'test-lead-1',
      phone: '+15551234567',
      userId: 'test-user',
      name: 'John Smith'
    },
    description: 'Initiate outbound call'
  },
  {
    name: 'hangupCall',
    data: {
      leadId: 'test-lead-1',
      callId: 'test-call-1',
      userId: 'test-user'
    },
    description: 'Hangup current call'
  }
];

async function testCallEventHandling() {
  console.log('📋 Testing Call Event Handling');
  console.log('==============================');
  
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(`ws://localhost:3005/ws?token=${token}`);
    let receivedEvents = [];
    
    ws.on('open', () => {
      console.log('✅ Connected to WebSocket server');
      console.log('⏳ Sending call events...');
      
      // Send call events after connection
      setTimeout(async () => {
        for (let i = 0; i < testCallEvents.length; i++) {
          const event = testCallEvents[i];
          
          try {
            console.log(`📤 Sending ${event.name}: ${event.description}`);
            console.log(`   Data: ${JSON.stringify(event.data, null, 2)}`);
            
            const message = {
              type: event.name,
              data: event.data
            };
            
            ws.send(JSON.stringify(message));
            console.log(`   ✅ ${event.name} sent successfully`);
            
            // Wait between events
            await new Promise(resolve => setTimeout(resolve, 1000));
            
          } catch (error) {
            console.log(`   ❌ Error sending ${event.name}: ${error.message}`);
          }
        }
        
        // Close after sending all events
        setTimeout(() => {
          ws.close();
          resolve(receivedEvents);
        }, 3000);
        
      }, 1000);
    });
    
    ws.on('message', (data) => {
      try {
        const message = JSON.parse(data.toString());
        
        if (message.event === 'connected') {
          console.log('📨 Connected to WebSocket server');
        } else {
          console.log(`📨 Received message: ${JSON.stringify(message, null, 2)}`);
          receivedEvents.push(message);
        }
        
      } catch (error) {
        console.log('📨 Raw message:', data.toString());
      }
    });
    
    ws.on('close', () => {
      console.log('🔌 WebSocket connection closed');
    });
    
    ws.on('error', (error) => {
      console.log('❌ WebSocket error:', error.message);
      reject(error);
    });
  });
}

async function runTest() {
  try {
    console.log('🚀 Starting call event handling test...');
    console.log('');
    
    const receivedEvents = await testCallEventHandling();
    
    console.log('\n📋 Test Results:');
    console.log('================');
    
    if (receivedEvents.length === 0) {
      console.log('❌ No events received');
      console.log('   This could mean:');
      console.log('   - Dialer is not listening for call events');
      console.log('   - Events are not being processed');
      console.log('   - There is a timing issue');
    } else {
      console.log(`✅ Received ${receivedEvents.length} events`);
      
      receivedEvents.forEach((event, index) => {
        console.log(`   Event ${index + 1}: ${event.type || event.event}`);
        if (event.data) {
          console.log(`   Data: ${JSON.stringify(event.data, null, 2)}`);
        }
      });
    }
    
    console.log('\n🎯 Expected Behavior:');
    console.log('   1. Dialer should receive initiateCall event');
    console.log('   2. Dialer should start call to specified phone number');
    console.log('   3. Dialer should update UI to "Calling" state');
    console.log('   4. Dialer should play call-initiated.wav sound');
    console.log('   5. Dialer should receive hangupCall event');
    console.log('   6. Dialer should end current call');
    console.log('   7. Dialer should update UI to "Call Ended" state');
    console.log('   8. Dialer should play call-hangup.wav sound');
    
    console.log('\n🎯 Next Steps:');
    console.log('   1. Check dialer console for event processing logs');
    console.log('   2. Verify UI state changes correctly');
    console.log('   3. Verify SFX files play correctly');
    console.log('   4. Test with real CRM integration');
    
  } catch (error) {
    console.log('❌ Test failed:', error.message);
    process.exit(1);
  }
}

// Run the test
runTest(); 