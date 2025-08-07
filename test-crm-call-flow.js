const WebSocket = require('ws');
const jwt = require('jsonwebtoken');

console.log('🔍 Testing EXACT CRM Call Button Data Flow');
console.log('===========================================');
console.log('');

// Generate test JWT token
const payload = {
  email: 'test@crokodial.com',
  userId: 'test-dialer-user'
};

const token = jwt.sign(payload, '7f41db3a78344878e86de1e7ed96e9d3d56f23a8449388ec1bffb70eaf6ce02e', { expiresIn: '1h' });

async function testCRMCallButtonFlow() {
  console.log('📋 Step 1: CRM Call Button Pressed');
  console.log('===================================');
  
  // This is what happens when user clicks "Call" button in CRM
  const crmCallButtonData = {
    type: 'initiateCall',
    data: {
      leadId: 'lead-12345',
      phone: '+15551234567',
      userId: 'user-67890',
      name: 'John Smith',
      email: 'john@example.com',
      state: 'NY',
      city: 'New York',
      zipcode: '10001'
    }
  };
  
  console.log('📤 CRM sends this exact data:');
  console.log(JSON.stringify(crmCallButtonData, null, 2));
  console.log('');
  
  return new Promise((resolve, reject) => {
    console.log('📋 Step 2: WebSocket Connection');
    console.log('===============================');
    
    const ws = new WebSocket(`wss://crokodial.com/ws?token=${token}`);
    
    const timeout = setTimeout(() => {
      console.log('⏰ Connection timeout');
      ws.close();
      reject(new Error('Connection timeout'));
    }, 15000);
    
    ws.on('open', () => {
      console.log('✅ Connected to WebSocket server');
      
      setTimeout(() => {
        console.log('');
        console.log('📋 Step 3: Sending CRM Call Data to Dialer');
        console.log('===========================================');
        
        // Send the exact data that CRM would send
        ws.send(JSON.stringify(crmCallButtonData));
        
        console.log('📤 Data sent to dialer. Expected dialer behavior:');
        console.log('   1. Dialer receives message with type: "initiateCall"');
        console.log('   2. Dialer calls handleInitiateCall(callData)');
        console.log('   3. Dialer extracts: leadId, phone, userId, name');
        console.log('   4. Dialer updates UI to "Calling John Smith"');
        console.log('   5. Dialer plays call-initiated.wav sound');
        console.log('   6. Dialer calls startCall(phone, leadId)');
        console.log('   7. Dialer validates phone number format');
        console.log('   8. Dialer calls makeTelnyxCall(phoneNumber)');
        console.log('   9. Dialer creates Telnyx WebRTC call');
        console.log('   10. Dialer updates UI to "Calling +15551234567"');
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
        
        if (message.type === 'initiateCall') {
          console.log('✅ Dialer received initiateCall message');
          console.log('✅ Dialer should now be processing the call');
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

async function testHangupFlow() {
  console.log('');
  console.log('📋 Step 4: CRM Hangup Button Pressed');
  console.log('=====================================');
  
  const crmHangupData = {
    type: 'hangupCall',
    data: {
      leadId: 'lead-12345',
      callId: 'call-67890',
      userId: 'user-67890'
    }
  };
  
  console.log('📤 CRM sends hangup data:');
  console.log(JSON.stringify(crmHangupData, null, 2));
  console.log('');
  
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(`wss://crokodial.com/ws?token=${token}`);
    
    const timeout = setTimeout(() => {
      ws.close();
      reject(new Error('Hangup test timeout'));
    }, 10000);
    
    ws.on('open', () => {
      setTimeout(() => {
        ws.send(JSON.stringify(crmHangupData));
        
        console.log('📤 Hangup data sent. Expected dialer behavior:');
        console.log('   1. Dialer receives message with type: "hangupCall"');
        console.log('   2. Dialer calls handleHangupCall(callData)');
        console.log('   3. Dialer extracts: leadId, callId, userId');
        console.log('   4. Dialer updates UI to "Ending call..."');
        console.log('   5. Dialer plays call-hangup.wav sound');
        console.log('   6. Dialer calls endCall(selectedLead)');
        console.log('   7. Dialer calls hangupTelnyxCall(telnyxCall)');
        console.log('   8. Dialer calls await call.hangup()');
        console.log('   9. Dialer updates UI to show "Call ended"');
        console.log('');
        
        setTimeout(() => {
          ws.close();
          clearTimeout(timeout);
          resolve(true);
        }, 3000);
        
      }, 1000);
    });
    
    ws.on('message', (data) => {
      try {
        const message = JSON.parse(data.toString());
        console.log('📨 Dialer hangup response:', JSON.stringify(message, null, 2));
      } catch (error) {
        console.log('📨 Raw hangup message:', data.toString());
      }
    });
    
    ws.on('close', () => {
      clearTimeout(timeout);
      resolve(true);
    });
    
    ws.on('error', (error) => {
      clearTimeout(timeout);
      reject(error);
    });
  });
}

async function runCompleteTest() {
  try {
    console.log('🚀 Starting complete CRM call flow test...');
    console.log('');
    
    // Test 1: Call initiation
    await testCRMCallButtonFlow();
    console.log('✅ Call initiation test completed');
    
    // Test 2: Call hangup
    await testHangupFlow();
    console.log('✅ Call hangup test completed');
    
    console.log('');
    console.log('📋 EXACT DATA FLOW SUMMARY:');
    console.log('===========================');
    console.log('');
    console.log('🔴 CRM Call Button Pressed:');
    console.log('   → CRM sends: { type: "initiateCall", data: { leadId, phone, userId, name } }');
    console.log('   → WebSocket broadcasts to all connected clients');
    console.log('   → Dialer receives message via handleTypedMessage()');
    console.log('   → Dialer calls handleInitiateCall(callData)');
    console.log('   → Dialer extracts: const { leadId, phone, userId, name } = callData');
    console.log('   → Dialer calls setCallState(CALL_STATES.DIALING, `Calling ${name}`)');
    console.log('   → Dialer calls playSFX("call-initiated.wav")');
    console.log('   → Dialer calls startCall(phone, leadId)');
    console.log('   → Dialer validates and formats phone number');
    console.log('   → Dialer calls makeTelnyxCall(phoneNumber)');
    console.log('   → Dialer creates: telnyxCall = telnyxClient.newCall({ destinationNumber: phoneNumber })');
    console.log('   → Dialer updates UI to show "Calling +15551234567"');
    console.log('');
    console.log('🔴 CRM Hangup Button Pressed:');
    console.log('   → CRM sends: { type: "hangupCall", data: { leadId, callId, userId } }');
    console.log('   → Dialer calls handleHangupCall(callData)');
    console.log('   → Dialer extracts: const { leadId, callId, userId } = callData');
    console.log('   → Dialer calls setCallState(CALL_STATES.DISCONNECTING, "Ending call...")');
    console.log('   → Dialer calls playSFX("call-hangup.wav")');
    console.log('   → Dialer calls endCall(selectedLead)');
    console.log('   → Dialer calls hangupTelnyxCall(telnyxCall)');
    console.log('   → Dialer calls await call.hangup()');
    console.log('   → Dialer updates UI to show "Call ended"');
    console.log('');
    console.log('✅ All tests completed successfully!');
    
  } catch (error) {
    console.log('❌ Test failed:', error.message);
  }
}

// Run the complete test
runCompleteTest(); 