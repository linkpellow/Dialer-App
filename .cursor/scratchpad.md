# Telnyx Webhook Event Flow Implementation Plan

## Background and Motivation

**User Request**: Implement the event flow: Telnyx webhooks send events to CRM backend → backend processes them in handleTelnyxCallEvent → emits normalized events (e.g. call_answered, call_hangup) via WebSocket → dialer listens and calls handlers like handleTelnyxCallAnswered, handleTelnyxCallHangup. Ensure clean separation: CRM backend manages data/UI; dialer handles audio/call control with real-time synced event updates. No duplicate logic in CRM.

**Goal**: Create a clean, properly separated event flow where CRM backend handles data management and UI updates, while dialer handles audio/call control with real-time synchronization.

## Key Challenges and Analysis

### **Current State Analysis:**

**✅ Existing Infrastructure:**
1. **Telnyx Webhook Endpoint** - `/api/webhooks/telnyx` receives events
2. **WebSocket Service** - Broadcasts events to connected clients
3. **SFX Mapping** - Sound effects for different events
4. **Dialer Event Handlers** - Basic WebSocket message handling

**❌ Issues to Address:**
1. **Missing handleTelnyxCallEvent** - No centralized event processing
2. **Inconsistent Event Names** - Mix of `call-answered` vs `call_answered`
3. **No Clean Separation** - CRM and dialer logic mixed
4. **Missing Normalized Events** - No standardized event format
5. **Duplicate Logic** - Some call handling in both CRM and dialer

### **Required Event Flow:**
```
Telnyx Webhook → CRM Backend → handleTelnyxCallEvent → Normalized Events → WebSocket → Dialer Handlers
```

## High-level Task Breakdown

### **Step 1: Backend Event Processing Architecture** 🔧
_Overall Goal_: Create centralized Telnyx event processing in CRM backend.

| # | Sub-Task | Success Criteria | Status |
|---|----------|-----------------|--------|
| 1.1 | **Create handleTelnyxCallEvent function** - Centralized event processor | Single function processes all Telnyx events | ⏳ PENDING |
| 1.2 | **Implement event normalization** - Standardize event names and format | Consistent event format across system | ⏳ PENDING |
| 1.3 | **Add data management logic** - Update call records, lead status | CRM manages all data/UI state | ⏳ PENDING |

### **Step 2: WebSocket Event Broadcasting** 🔧
_Overall Goal_: Implement clean WebSocket broadcasting of normalized events.

| # | Sub-Task | Success Criteria | Status |
|---|----------|-----------------|--------|
| 2.1 | **Update WebSocket service** - Emit normalized events | WebSocket broadcasts standardized events | ⏳ PENDING |
| 2.2 | **Implement event mapping** - Map Telnyx events to normalized format | Clean event transformation | ⏳ PENDING |
| 2.3 | **Add SFX integration** - Maintain sound effects with new events | SFX still works with normalized events | ⏳ PENDING |

### **Step 3: Dialer Event Handler Implementation** 🔧
_Overall Goal_: Create clean dialer event handlers for audio/call control.

| # | Sub-Task | Success Criteria | Status |
|---|----------|-----------------|--------|
| 3.1 | **Implement handleTelnyxCallAnswered** - Handle answered calls | Dialer responds to call answered events | ⏳ PENDING |
| 3.2 | **Implement handleTelnyxCallHangup** - Handle call hangup | Dialer responds to call hangup events | ⏳ PENDING |
| 3.3 | **Add call state management** - Update dialer call states | Clean call state transitions | ⏳ PENDING |

### **Step 4: Clean Separation Implementation** 🔧
_Overall Goal_: Ensure proper separation of concerns between CRM and dialer.

| # | Sub-Task | Success Criteria | Status |
|---|----------|-----------------|--------|
| 4.1 | **Remove duplicate logic** - Clean up overlapping functionality | No duplicate call handling | ⏳ PENDING |
| 4.2 | **Define clear responsibilities** - CRM: data/UI, Dialer: audio/control | Clear separation of concerns | ⏳ PENDING |
| 4.3 | **Test event flow** - Verify complete event pipeline | End-to-end event flow works | ⏳ PENDING |

## Project Status Board

### **To Do** 📋
- [ ] Create handleTelnyxCallEvent function
- [ ] Implement event normalization
- [ ] Add data management logic
- [ ] Update WebSocket service
- [ ] Implement event mapping
- [ ] Add SFX integration
- [ ] Implement handleTelnyxCallAnswered
- [ ] Implement handleTelnyxCallHangup
- [ ] Add call state management
- [ ] Remove duplicate logic
- [ ] Define clear responsibilities
- [ ] Test event flow

### **In Progress** 🔄
- [ ] Architecture planning

### **Done** ✅
- [x] Analyzed current codebase
- [x] Identified existing infrastructure
- [x] Created implementation plan

## Current Status / Progress Tracking

**Status**: **PLANNING** - Analyzing current architecture and creating implementation plan.

**Implementation Steps**:
1. ⏳ **Step 1**: Backend Event Processing Architecture (Centralized processing)
2. ⏳ **Step 2**: WebSocket Event Broadcasting (Normalized events)
3. ⏳ **Step 3**: Dialer Event Handler Implementation (Audio/call control)
4. ⏳ **Step 4**: Clean Separation Implementation (Remove duplicates)

**Next Step**: Create handleTelnyxCallEvent function in backend

## Executor's Feedback or Assistance Requests

**Ready to proceed with Step 1**: Creating the centralized handleTelnyxCallEvent function in the CRM backend to process all Telnyx webhook events and emit normalized events via WebSocket.

## Lessons

- **Event Normalization**: Standardize event names and format across system
- **Separation of Concerns**: CRM handles data/UI, dialer handles audio/control
- **Centralized Processing**: Single function to handle all Telnyx events
- **Clean Architecture**: Remove duplicate logic between CRM and dialer
