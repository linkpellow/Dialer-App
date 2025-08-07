const WebSocket = require('ws');
const jwt = require('jsonwebtoken');

console.log('🔍 DEBUGGING: Why is the name not showing up?');
console.log('==============================================');
console.log('');

// Generate test JWT token
const payload = {
  email: 'test@crokodial.com',
  userId: 'test-dialer-user'
};

const token = jwt.sign(payload, '7f41db3a78344878e86de1e7ed96e9d3d56f23a8449388ec1bffb70eaf6ce02e', { expiresIn: '1h' });

async function debugNameIssue() {
  console.log('📋 Step 1: CRM sends EXACT data for "Link Pellow"');
  console.log('===================================================');
  
  // EXACT data that CRM should send
  const crmData = {
    _id: "688fe142929bf8275a8db0d4",
    name: "Link Pellow",
    phone: "2694621403",
    email: "linkpellow@crokodial.com",
    state: "FL",
    city: "",
    zipcode: "33545"
  };
  
  console.log('📤 CRM Lead Data:');
  console.log(JSON.stringify(crmData, null, 2));
  console.log('');
  
  return new Promise((resolve, reject) => {
    console.log('📋 Step 2: Testing WebSocket Connection');
    console.log('=======================================');
    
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
        console.log('📋 Step 3: Sending selectLead with EXACT field names');
        console.log('==================================================');
        
        // EXACT message format the dialer expects
        const selectLeadMessage = {
          type: 'selectLead',
          data: {
            leadId: crmData._id,           // "688fe142929bf8275a8db0d4"
            name: crmData.name,            // "Link Pellow"
            phone: crmData.phone,          // "2694621403"
            email: crmData.email,          // "linkpellow@crokodial.com"
            state: crmData.state,          // "FL"
            city: crmData.city,            // ""
            zipcode: crmData.zipcode       // "33545"
          }
        };
        
        console.log('📤 Sending selectLead message:');
        console.log(JSON.stringify(selectLeadMessage, null, 2));
        console.log('');
        console.log('🔍 Checking field names:');
        console.log('  - leadId:', selectLeadMessage.data.leadId);
        console.log('  - name:', selectLeadMessage.data.name);
        console.log('  - phone:', selectLeadMessage.data.phone);
        console.log('  - email:', selectLeadMessage.data.email);
        console.log('');
        
        ws.send(JSON.stringify(selectLeadMessage));
        
        setTimeout(() => {
          console.log('');
          console.log('📋 Step 4: Sending initiateCall with EXACT field names');
          console.log('=====================================================');
          
          const initiateCallMessage = {
            type: 'initiateCall',
            data: {
              leadId: crmData._id,         // "688fe142929bf8275a8db0d4"
              name: crmData.name,          // "Link Pellow"
              phone: crmData.phone,        // "2694621403"
              userId: 'USER_1'             // "USER_1"
            }
          };
          
          console.log('📤 Sending initiateCall message:');
          console.log(JSON.stringify(initiateCallMessage, null, 2));
          console.log('');
          console.log('🔍 Checking field names:');
          console.log('  - leadId:', initiateCallMessage.data.leadId);
          console.log('  - name:', initiateCallMessage.data.name);
          console.log('  - phone:', initiateCallMessage.data.phone);
          console.log('  - userId:', initiateCallMessage.data.userId);
          console.log('');
          
          ws.send(JSON.stringify(initiateCallMessage));
          
          console.log('📋 Step 5: Expected Dialer Behavior');
          console.log('===================================');
          console.log('Expected dialer to:');
          console.log('  1. Receive selectLead message');
          console.log('  2. Extract name: "Link Pellow"');
          console.log('  3. Update selectedLead.name = "Link Pellow"');
          console.log('  4. Call selectLead(selectedLead)');
          console.log('  5. Display "Link Pellow" in UI');
          console.log('  6. Receive initiateCall message');
          console.log('  7. Extract name: "Link Pellow"');
          console.log('  8. Show "Calling Link Pellow"');
          console.log('');
          console.log('🔍 If name is NOT showing, possible issues:');
          console.log('  1. Wrong field name (should be "name", not "fullName", etc.)');
          console.log('  2. Missing "name" field in message');
          console.log('  3. Dialer not processing selectLead message');
          console.log('  4. UI not updating after selectLead');
          console.log('  5. WebSocket not connected properly');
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
          console.log('🔍 Checking if name field is present:', !!message.data.name);
          console.log('🔍 Name value:', message.data.name);
        } else if (message.type === 'initiateCall') {
          console.log('✅ Dialer received initiateCall message');
          console.log('🔍 Checking if name field is present:', !!message.data.name);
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

async function runDebug() {
  try {
    console.log('🚀 Starting name debugging...');
    console.log('');
    
    await debugNameIssue();
    
    console.log('');
    console.log('📋 TROUBLESHOOTING CHECKLIST:');
    console.log('=============================');
    console.log('');
    console.log('🔍 Check CRM side:');
    console.log('   1. Is CRM sending "name" field (not "fullName", "leadName", etc.)?');
    console.log('   2. Is the name value actually "Link Pellow"?');
    console.log('   3. Is the WebSocket message structure correct?');
    console.log('   4. Are both selectLead and initiateCall messages being sent?');
    console.log('');
    console.log('🔍 Check Dialer side:');
    console.log('   1. Is dialer receiving the messages?');
    console.log('   2. Is handleTypedMessage() being called?');
    console.log('   3. Is handleLeadSelection() being called?');
    console.log('   4. Is selectedLead.name being set correctly?');
    console.log('   5. Is selectLead() function updating the UI?');
    console.log('   6. Is the dialer window visible and showing the lead?');
    console.log('');
    console.log('🔍 Check WebSocket:');
    console.log('   1. Is dialer connected to wss://crokodial.com/ws?');
    console.log('   2. Is authentication working?');
    console.log('   3. Are messages being broadcasted correctly?');
    console.log('');
    console.log('🎯 Most likely issues:');
    console.log('   1. Wrong field name in CRM (should be "name")');
    console.log('   2. Dialer not processing selectLead message');
    console.log('   3. UI not updating after lead selection');
    console.log('   4. WebSocket connection issues');
    
  } catch (error) {
    console.log('❌ Debug failed:', error.message);
  }
}

// Run the debug
runDebug(); 