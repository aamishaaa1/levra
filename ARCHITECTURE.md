# Levra Architecture

## System Overview

Levra implements programmable money streams on Bitcoin Cash using the Layla CHIPs upgrade. The system enables continuous, conditional, and safe payment flows entirely on-chain.

## Core Components

### 1. StreamController
**Purpose**: Main orchestration layer  
**Layla CHIPs Used**: All (Loops, Functions, P2S, Bitwise)

The StreamController coordinates all stream operations:
- Stream creation and initialization
- Claim processing with conditional checks
- State management and updates
- Emergency overrides

```typescript
// Example: Create a payroll stream
const stream = StreamController.createStream({
  recipient: 'employee_address',
  amount: 100000000000n, // 1000 BCH
  rate: 1902587n, // per block
  timeUnit: TimeUnit.BLOCK
});
```

### 2. RateEngine
**Purpose**: Time-based payment calculations  
**Layla CHIPs Used**: Functions (for validation)

Handles all rate calculations:
- Claimable amount based on elapsed time
- Support for multiple time units (second, minute, block, hour, day)
- Expiration checking
- Depletion estimation

```typescript
// Calculate claimable amount
const claimable = RateEngine.calculateClaimable(stream, currentTime);
```

### 3. ConditionEngine
**Purpose**: Multi-condition logic evaluation  
**Layla CHIPs Used**: Bitwise (for flag operations)

Manages condition flags using bitwise operations:
- ACTIVE (0x01) - Stream is running
- PAUSED (0x02) - Temporarily stopped
- DISPUTED (0x04) - In dispute mode
- EXPIRED (0x08) - Time limit reached
- SERVICE_ON (0x10) - Service is active
- MILESTONE_1 (0x20) - First milestone
- MILESTONE_2 (0x40) - Second milestone
- EMERGENCY (0x80) - Emergency mode

```typescript
// Check if stream can be claimed
const canClaim = ConditionEngine.canClaim(stream);

// Set multiple conditions
const conditions = ConditionFlag.ACTIVE | ConditionFlag.SERVICE_ON;
```

### 4. LoopRenewal
**Purpose**: UTXO renewal system  
**Layla CHIPs Used**: Loops (for continuous streaming)

Implements the loop mechanism:
- Execute loop iteration (claim + renew)
- Pause/resume streams
- Terminate streams
- Loop efficiency tracking

```typescript
// Execute a loop iteration
const result = LoopRenewal.executeLoop(stream, currentTime);
// result.newUTXO contains the renewed stream
// result.claimedAmount is the payment
// result.shouldContinue indicates if loop continues
```

### 5. SafetyModule
**Purpose**: Emergency override and dispute resolution  
**Layla CHIPs Used**: P2S (Pay-to-Script)

Provides safety mechanisms:
- Emergency override with special key
- Dispute initiation and resolution
- Kill switch functionality
- Fund redirection

```typescript
// Execute emergency override
const result = SafetyModule.executeOverride(stream, request, emergencyKey);

// Initiate dispute
const disputed = SafetyModule.initiateDispute(stream, reason);
```

## Data Flow

### Stream Creation Flow
```
User Request
    ↓
StreamController.createStream()
    ↓
Initialize StreamUTXO
    ↓
Set ACTIVE condition (Bitwise)
    ↓
Return Stream UTXO
```

### Claim Flow (Loop Iteration)
```
Claim Request
    ↓
ConditionEngine.canClaim() (Bitwise)
    ↓
RateEngine.calculateClaimable() (Functions)
    ↓
LoopRenewal.executeLoop() (Loops)
    ↓
Create New UTXO with updated state
    ↓
Return claimed amount + new UTXO
```

### Emergency Override Flow
```
Override Request
    ↓
SafetyModule.executeOverride() (P2S)
    ↓
Verify emergency key signature
    ↓
Set EMERGENCY flag (Bitwise)
    ↓
Redirect funds to new recipient
    ↓
Return overridden UTXO
```

## UTXO State Machine

```
┌─────────────┐
│   CREATED   │
│ (ACTIVE=1)  │
└──────┬──────┘
       │
       ├──────────────┐
       │              │
       ▼              ▼
┌─────────────┐  ┌─────────────┐
│   PAUSED    │  │  DISPUTED   │
│ (PAUSED=1)  │  │(DISPUTED=1) │
└──────┬──────┘  └──────┬──────┘
       │                │
       │                ▼
       │         ┌─────────────┐
       │         │  RESOLVED   │
       │         └──────┬──────┘
       │                │
       └────────┬───────┘
                │
                ▼
         ┌─────────────┐
         │   EXPIRED   │
         │ (EXPIRED=1) │
         └─────────────┘
```

## Layla CHIPs Integration

### Loops CHIP
**Used in**: LoopRenewal, StreamController

Enables continuous streaming by creating a new UTXO after each claim:
1. Recipient claims funds
2. New UTXO created with updated state
3. Loop counter incremented
4. Process repeats until depleted or terminated

**Key Feature**: Each claim is a loop iteration, enabling infinite streaming.

### Functions CHIP
**Used in**: RateEngine, ConditionEngine, All contracts

Provides conditional execution:
1. Validate conditions before allowing claims
2. Check time-based constraints
3. Enforce rate limits
4. Verify signatures and permissions

**Key Feature**: Smart contracts can execute different code paths based on conditions.

### P2S (Pay-to-Script) CHIP
**Used in**: SafetyModule, EmergencyOverride contract

Enables emergency overrides:
1. Special emergency key can override normal flow
2. Dispute resolution mechanism
3. Kill switch for immediate termination
4. Fund redirection in emergencies

**Key Feature**: Safety net for dispute resolution without requiring both parties.

### Bitwise CHIP
**Used in**: ConditionEngine, All contracts

Combines multiple conditions efficiently:
1. 8-bit flag field stores multiple states
2. Bitwise AND/OR/XOR for condition checks
3. Compact representation (1 byte = 8 conditions)
4. Efficient on-chain storage

**Key Feature**: Multiple conditions in a single byte, reducing transaction size.

## Smart Contract Scripts

### StreamInit.cash
Initializes a new payment stream with validation.

### StreamWithdraw.cash
Allows conditional withdrawal with bitwise flag checks.

### StreamRenew.cash
Implements loop-based UTXO renewal.

### EmergencyOverride.cash
Provides P2S emergency mechanisms.

## Security Considerations

1. **Signature Verification**: All operations require valid signatures
2. **Condition Checks**: Bitwise flags prevent unauthorized claims
3. **Emergency Key**: Separate key for dispute resolution
4. **Loop Limits**: Optional max loops to prevent infinite streams
5. **Time Validation**: Prevents back-claiming and future claims

## Performance Optimizations

1. **Bitwise Operations**: Fast condition checking (single byte)
2. **Loop Counter**: Efficient iteration tracking
3. **Compact State**: Minimal on-chain data
4. **OP_RETURN**: Metadata storage without bloating UTXO set

## Use Case Implementations

### 1. Streaming Payroll
- Rate: Per block or per day
- Conditions: ACTIVE + employment status
- Loop: Continuous until terminated

### 2. Pay-per-Use Subscription
- Rate: Per minute or per hour
- Conditions: ACTIVE + SERVICE_ON
- Loop: Continues while service active

### 3. Milestone Escrow
- Rate: Per milestone
- Conditions: ACTIVE + MILESTONE_X
- Loop: Iterates through milestones

### 4. DAO Drip Funding
- Rate: Per day with limit
- Conditions: ACTIVE
- Loop: Continuous with rate limit

### 5. Smart Invoice
- Rate: Time-based with discount
- Conditions: ACTIVE + payment_current
- Loop: Until invoice paid or expired

## Testing Strategy

Each use case has comprehensive tests:
- `payroll.test.ts` - Continuous streaming
- `subscription.test.ts` - Conditional payments
- `escrow.test.ts` - Milestone-based release
- `dao-drip.test.ts` - Rate-limited funding
- `override.test.ts` - Emergency mechanisms

## Future Enhancements

1. **Multi-recipient streams**: Split payments to multiple parties
2. **Dynamic rates**: Adjust rate based on conditions
3. **Nested conditions**: More complex condition logic
4. **Oracle integration**: External data for conditions
5. **Cross-chain bridges**: Stream to other chains
