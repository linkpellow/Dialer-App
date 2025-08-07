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

async function testExactCRMFlow() {
  console.log('📋 Step 1: CRM "Call" Button Pressed');
  console.log('=====================================');
  
  // EXACT data from CRM Leads.tsx handleDial function
  const crmLeadData = {
    _id: "688fe142929bf8275a8db0d4",
    name: "Link Pellow",
    phone: "2694621403",
    email: "linkpellow@crokodial.com",
    state: "FL",
    city: "",
    zipcode: "33545"
  };
  
  console.log('📤 CRM Lead Data (from handleDial function):');
  console.log(JSON.stringify(crmLeadData, null, 2));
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
        console.log('📋 Step 3: CRM Sends Message 1 - selectLead');
        console.log('=============================================');
        
        // EXACT Message 1: selectLead (from CRM Leads.tsx line 2290-2300)
        const selectLeadMessage = {
          type: 'selectLead',
          data: {
            name: crmLeadData.name,           // "Link Pellow"
            phone: crmLeadData.phone || '',   // "2694621403"
            leadId: crmLeadData._id,          // "688fe142929bf8275a8db0d4"
            email: crmLeadData.email || '',   // "linkpellow@crokodial.com"
            state: crmLeadData.state || '',   // "FL"
            city: crmLeadData.city || '',     // ""
            zipcode: crmLeadData.zipcode || '' // "33545"
          }
        };
        
        console.log('📤 CRM sends selectLead message:');
        console.log(JSON.stringify(selectLeadMessage, null, 2));
        console.log('');
        
        ws.send(JSON.stringify(selectLeadMessage));
        
        setTimeout(() => {
          console.log('');
          console.log('📋 Step 4: CRM Sends Message 2 - initiateCall');
          console.log('==============================================');
          
          // EXACT Message 2: initiateCall (from CRM Leads.tsx line 2415-2425)
          const initiateCallMessage = {
            type: 'initiateCall',
            data: {
              leadId: crmLeadData._id,        // "688fe142929bf8275a8db0d4"
              name: crmLeadData.name,         // "Link Pellow"
              phone: crmLeadData.phone || '', // "2694621403"
              userId: 'USER_1'                // From getToken() ? 'USER_1' : 'UNKNOWN_USER'
            }
          };
          
          console.log('📤 CRM sends initiateCall message:');
          console.log(JSON.stringify(initiateCallMessage, null, 2));
          console.log('');
          
          ws.send(JSON.stringify(initiateCallMessage));
          
          console.log('📋 Step 5: Expected Dialer Processing');
          console.log('=====================================');
          console.log('Expected dialer behavior for selectLead:');
          console.log('   1. Dialer receives message with type: "selectLead"');
          console.log('   2. Dialer calls handleTypedMessage(message)');
          console.log('   3. Dialer calls handleLeadSelection(leadData)');
          console.log('   4. Dialer extracts: leadId, name, phone, email, state, city, zipcode');
          console.log('   5. Dialer updates selectedLead = { id, name, phone, email, state, city, zipcode }');
          console.log('   6. Dialer calls selectLead(selectedLead) to update UI');
          console.log('   7. Dialer displays: "Link Pellow (2694621403)"');
          console.log('');
          console.log('Expected dialer behavior for initiateCall:');
          console.log('   1. Dialer receives message with type: "initiateCall"');
          console.log('   2. Dialer calls handleInitiateCall(callData)');
          console.log('   3. Dialer extracts: const { leadId, phone, userId, name } = callData');
          console.log('   4. Dialer calls setCallState(CALL_STATES.DIALING, "Calling Link Pellow")');
          console.log('   5. Dialer calls playSFX("call-initiated.wav")');
          console.log('   6. Dialer calls startCall("2694621403", "688fe142929bf8275a8db0d4")');
          console.log('   7. Dialer validates phone: "2694621403" → "+12694621403"');
          console.log('   8. Dialer calls makeTelnyxCall("+12694621403")');
          console.log('   9. Dialer creates: telnyxCall = telnyxClient.newCall({ destinationNumber: "+12694621403" })');
          console.log('   10. Dialer updates UI to show "Calling +12694621403"');
          console.log('');
          
          setTimeout(() => {
            ws.close();
            clearTimeout(timeout);
            resolve(true);
          }, 5000);
          
        }, 2000);
        
      }, 2000);
    });
    
    ws.on('message', (data) => {
      try {
        const message = JSON.parse(data.toString());
        console.log('📨 Dialer response:', JSON.stringify(message, null, 2));
        
        if (message.type === 'selectLead') {
          console.log('✅ Dialer received selectLead message');
        } else if (message.type === 'initiateCall') {
          console.log('✅ Dialer received initiateCall message');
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

async function runExactTest() {
  try {
    console.log('🚀 Starting EXACT CRM data flow test...');
    console.log('');
    
    await testExactCRMFlow();
    
    console.log('');
    console.log('📋 EXACT DATA FLOW SUMMARY:');
    console.log('===========================');
    console.log('');
    console.log('🔴 CRM Side (Leads.tsx):');
    console.log('   1. User clicks "Call" button → handleDial(lead) called');
    console.log('   2. Lead name construction: "Link Pellow"');
    console.log('   3. WebSocket connection check: socket.readyState === WebSocket.OPEN');
    console.log('   4. Message 1 sent: socket.send(JSON.stringify(selectLeadMessage))');
    console.log('   5. Message 2 sent: webSocketService.sendMessage(initiateCallMessage)');
    console.log('');
    console.log('🔴 Dialer Side (renderer.js):');
    console.log('   1. WebSocket receives selectLead message');
    console.log('   2. handleTypedMessage() → handleLeadSelection(leadData)');
    console.log('   3. selectedLead = { id: "688fe142929bf8275a8db0d4", name: "Link Pellow", phone: "2694621403" }');
    console.log('   4. UI updates to show selected lead');
    console.log('   5. WebSocket receives initiateCall message');
    console.log('   6. handleTypedMessage() → handleInitiateCall(callData)');
    console.log('   7. const { leadId, phone, userId, name } = callData');
    console.log('   8. setCallState(CALL_STATES.DIALING, "Calling Link Pellow")');
    console.log('   9. playSFX("call-initiated.wav")');
    console.log('   10. startCall("2694621403", "688fe142929bf8275a8db0d4")');
    console.log('   11. Phone validation: "2694621403" → "+12694621403"');
    console.log('   12. makeTelnyxCall("+12694621403")');
    console.log('   13. telnyxCall = telnyxClient.newCall({ destinationNumber: "+12694621403" })');
    console.log('   14. UI shows "Calling +12694621403"');
    console.log('');
    console.log('✅ EXACT data flow test completed!');
    
  } catch (error) {
    console.log('❌ Test failed:', error.message);
  }
}

// Run the exact test
runExactTest(); 