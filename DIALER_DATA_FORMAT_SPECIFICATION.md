# 🎯 DIALER DATA FORMAT SPECIFICATION

## ⚠️ CRITICAL: Exact Data Format Requirements

The dialer expects **EXACT** data formats. Any deviation will cause failures.

---

## 📋 WebSocket Message Format

### **Message Structure**
```javascript
{
  "type": "messageType",    // REQUIRED - Must be exact string
  "data": {                 // REQUIRED - Must be object
    // ... specific fields
  }
}
```

### **NO Headers/Metadata**
- ❌ **NO custom headers**
- ❌ **NO metadata fields**
- ❌ **NO hidden fields**
- ✅ **ONLY JSON message body**

---

## 📤 CRM → Dialer Messages

### **1. selectLead Message (REQUIRED)**
```javascript
{
  "type": "selectLead",     // ← EXACT string required
  "data": {
    "leadId": "688fe142929bf8275a8db0d4",  // ← REQUIRED - MongoDB ObjectId
    "name": "Link Pellow",                  // ← REQUIRED - String
    "phone": "2694621403",                  // ← REQUIRED - String (raw format)
    "email": "linkpellow@crokodial.com",   // ← OPTIONAL - String
    "state": "FL",                          // ← OPTIONAL - String
    "city": "",                             // ← OPTIONAL - String
    "zipcode": "33545"                      // ← OPTIONAL - String
  }
}
```

### **2. initiateCall Message (REQUIRED)**
```javascript
{
  "type": "initiateCall",   // ← EXACT string required
  "data": {
    "leadId": "688fe142929bf8275a8db0d4",  // ← REQUIRED - MongoDB ObjectId
    "name": "Link Pellow",                  // ← REQUIRED - String
    "phone": "2694621403",                  // ← REQUIRED - String (raw format)
    "userId": "USER_1"                      // ← REQUIRED - String
  }
}
```

### **3. hangupCall Message (OPTIONAL)**
```javascript
{
  "type": "hangupCall",     // ← EXACT string required
  "data": {
    "leadId": "688fe142929bf8275a8db0d4",  // ← REQUIRED - MongoDB ObjectId
    "callId": "call-67890",                 // ← OPTIONAL - String
    "userId": "USER_1"                      // ← REQUIRED - String
  }
}
```

---

## 🔍 Dialer Data Processing

### **selectLead Processing**
```javascript
function handleLeadSelection(leadData) {
  // EXACT field extraction:
  selectedLead = {
    id: leadData.leadId,        // ← MUST be present
    name: leadData.name,        // ← MUST be present
    phone: leadData.phone,      // ← MUST be present
    email: leadData.email || '', // ← Optional, defaults to empty string
    state: leadData.state || '', // ← Optional, defaults to empty string
    city: leadData.city || '',   // ← Optional, defaults to empty string
    zipcode: leadData.zipcode || '' // ← Optional, defaults to empty string
  };
}
```

### **initiateCall Processing**
```javascript
async function handleInitiateCall(callData) {
  // EXACT field extraction:
  const { leadId, phone, userId, name } = callData;
  // leadId: ← MUST be present
  // phone: ← MUST be present
  // userId: ← MUST be present
  // name: ← MUST be present
}
```

---

## ⚠️ CRITICAL REQUIREMENTS

### **1. Field Names Must Be Exact**
- ✅ `leadId` (not `lead_id`, `id`, `_id`)
- ✅ `name` (not `fullName`, `leadName`)
- ✅ `phone` (not `phoneNumber`, `telephone`)
- ✅ `email` (not `emailAddress`)
- ✅ `state` (not `province`, `region`)
- ✅ `city` (not `town`, `municipality`)
- ✅ `zipcode` (not `zip`, `postalCode`)

### **2. Data Types Must Be Correct**
- **leadId**: String (MongoDB ObjectId format)
- **name**: String
- **phone**: String (raw format, dialer will format to E.164)
- **email**: String
- **state**: String
- **city**: String
- **zipcode**: String
- **userId**: String

### **3. Message Order Matters**
1. **FIRST**: Send `selectLead` message
2. **SECOND**: Send `initiateCall` message
3. **OPTIONAL**: Send `hangupCall` message

### **4. Phone Number Format**
- **CRM sends**: Raw format (`"2694621403"`)
- **Dialer processes**: Converts to E.164 (`"+12694621403"`)
- **Telnyx receives**: E.164 format (`"+12694621403"`)

---

## 🚨 COMMON FAILURE POINTS

### **1. Wrong Field Names**
```javascript
// ❌ WRONG - Will fail
{
  "type": "selectLead",
  "data": {
    "lead_id": "688fe142929bf8275a8db0d4",  // ← Wrong field name
    "fullName": "Link Pellow",               // ← Wrong field name
    "phoneNumber": "2694621403"              // ← Wrong field name
  }
}

// ✅ CORRECT
{
  "type": "selectLead",
  "data": {
    "leadId": "688fe142929bf8275a8db0d4",   // ← Correct field name
    "name": "Link Pellow",                   // ← Correct field name
    "phone": "2694621403"                    // ← Correct field name
  }
}
```

### **2. Missing Required Fields**
```javascript
// ❌ WRONG - Will fail
{
  "type": "initiateCall",
  "data": {
    "leadId": "688fe142929bf8275a8db0d4",
    "name": "Link Pellow"
    // ← Missing "phone" and "userId" - REQUIRED fields
  }
}
```

### **3. Wrong Message Type**
```javascript
// ❌ WRONG - Will fail
{
  "type": "select_lead",  // ← Wrong message type
  "data": { ... }
}

// ✅ CORRECT
{
  "type": "selectLead",   // ← Correct message type
  "data": { ... }
}
```

### **4. Wrong Data Structure**
```javascript
// ❌ WRONG - Will fail
{
  "selectLead": {  // ← Wrong structure
    "leadId": "...",
    "name": "..."
  }
}

// ✅ CORRECT
{
  "type": "selectLead",  // ← Correct structure
  "data": {
    "leadId": "...",
    "name": "..."
  }
}
```

---

## 📋 CRM Integration Checklist

### **Before Sending Messages:**
- [ ] WebSocket connected to `wss://crokodial.com/ws`
- [ ] Authentication token valid
- [ ] Lead data available
- [ ] Phone number in raw format
- [ ] All required fields present

### **Message 1 (selectLead):**
- [ ] `type: "selectLead"` (exact string)
- [ ] `data.leadId` present (MongoDB ObjectId)
- [ ] `data.name` present (string)
- [ ] `data.phone` present (raw format string)
- [ ] Optional fields: `email`, `state`, `city`, `zipcode`

### **Message 2 (initiateCall):**
- [ ] `type: "initiateCall"` (exact string)
- [ ] `data.leadId` present (MongoDB ObjectId)
- [ ] `data.name` present (string)
- [ ] `data.phone` present (raw format string)
- [ ] `data.userId` present (string)

### **Message 3 (hangupCall) - Optional:**
- [ ] `type: "hangupCall"` (exact string)
- [ ] `data.leadId` present (MongoDB ObjectId)
- [ ] `data.userId` present (string)
- [ ] `data.callId` optional (string)

---

## 🎯 Summary

**The dialer expects EXACT data formats with NO headers, metadata, or hidden fields.**
**Any deviation from these specifications will cause the integration to fail.**

**Key Points:**
1. **NO custom headers** - Only JSON message body
2. **EXACT field names** - Case sensitive
3. **REQUIRED fields** - Must be present
4. **CORRECT data types** - Strings for all fields
5. **PROPER message order** - selectLead first, then initiateCall 