# Levra Usage Guide

## Installation

```bash
cd contracts
npm install
```

## Running Tests

```bash
# Run all tests
npm test

# Run specific test file
npm test payroll.test.ts

# Watch mode
npm run test:watch

# Coverage report
npm run test:coverage
```

## Running Examples

```bash
# Run complete example
npm run example

# Or with ts-node
npx ts-node examples/complete-example.ts
```

## Building

```bash
# Compile TypeScript
npm run build

# Clean build artifacts
npm run clean
```

## API Reference

### StreamController

Main orchestration class for stream operations.

#### createStream(params: StreamParams): StreamUTXO

Creates a new payment stream.

```typescript
const stream = StreamController.createStream({
  recipient: 'bch_address',
  amount: 100000000000n,
  rate: 1902587n,
  timeUnit: TimeUnit.BLOCK,
  duration: 52560,
  emergencyKey: 'emergency_address',
  conditions: ConditionFlag.ACTIVE
});
```

#### claim(stream: StreamUTXO, currentTime: number, amount?: bigint): RenewalResult

Claims funds from a stream.

```typescript
const result = StreamController.claim(stream, currentTime);
console.log(`Claimed: ${result.claimedAmount}`);
console.log(`New loop: ${result.newUTXO.loopCounter}`);
```

#### pause(stream: StreamUTXO): StreamUTXO

Pauses a stream.

```typescript
stream = StreamController.pause(stream);
```

#### resume(stream: StreamUTXO, currentTime: number): StreamUTXO

Resumes a paused stream.

```typescript
stream = StreamController.resume(stream, currentTime);
```

#### terminate(stream: StreamUTXO): StreamUTXO

Terminates a stream.

```typescript
stream = StreamController.terminate(stream);
```

#### getState(stream: StreamUTXO, currentTime: number): StreamState

Gets current stream state.

```typescript
const state = StreamController.getState(stream, currentTime);
console.log(`Active: ${state.isActive}`);
console.log(`Claimable: ${state.claimableAmount}`);
```

### RateEngine

Handles payment rate calculations.

#### calculateClaimable(stream: StreamUTXO, currentTime: number): bigint

Calculates claimable amount based on elapsed time.

```typescript
const claimable = RateEngine.calculateClaimable(stream, currentTime);
```

#### isExpired(stream: StreamUTXO, currentTime: number): boolean

Checks if stream has expired.

```typescript
if (RateEngine.isExpired(stream, currentTime)) {
  console.log('Stream expired');
}
```

#### estimateDepletion(stream: StreamUTXO): number

Estimates when stream will be depleted.

```typescript
const depletionTime = RateEngine.estimateDepletion(stream);
```

### ConditionEngine

Manages bitwise condition flags.

#### hasCondition(stream: StreamUTXO, flag: ConditionFlag): boolean

Checks if a condition is set.

```typescript
if (ConditionEngine.hasCondition(stream, ConditionFlag.ACTIVE)) {
  console.log('Stream is active');
}
```

#### canClaim(stream: StreamUTXO): boolean

Validates if stream can be claimed.

```typescript
if (ConditionEngine.canClaim(stream)) {
  const result = StreamController.claim(stream, currentTime);
}
```

#### setCondition(conditions: number, flag: ConditionFlag): number

Sets a condition flag.

```typescript
const newConditions = ConditionEngine.setCondition(
  stream.conditions,
  ConditionFlag.SERVICE_ON
);
```

#### clearCondition(conditions: number, flag: ConditionFlag): number

Clears a condition flag.

```typescript
const newConditions = ConditionEngine.clearCondition(
  stream.conditions,
  ConditionFlag.PAUSED
);
```

### SafetyModule

P2S emergency override mechanisms.

#### executeOverride(stream: StreamUTXO, request: OverrideRequest, emergencyKey: Buffer): OverrideResult

Executes emergency override.

```typescript
const request = SafetyModule.createOverrideRequest(
  stream.streamId,
  OverrideReason.DISPUTE,
  emergencyKey,
  newRecipient
);

const result = SafetyModule.executeOverride(stream, request, emergencyKey);
if (result.success) {
  stream = result.newUTXO!;
}
```

#### initiateDispute(stream: StreamUTXO, reason: string): StreamUTXO

Initiates a dispute.

```typescript
stream = SafetyModule.initiateDispute(stream, 'Payment disagreement');
```

#### resolveDispute(stream: StreamUTXO, resolution: 'resume' | 'redirect', newRecipient?: Buffer): StreamUTXO

Resolves a dispute.

```typescript
// Resume stream
stream = SafetyModule.resolveDispute(stream, 'resume');

// Or redirect funds
stream = SafetyModule.resolveDispute(stream, 'redirect', newRecipient);
```

#### killSwitch(stream: StreamUTXO): StreamUTXO

Executes kill switch (returns funds to sender).

```typescript
stream = SafetyModule.killSwitch(stream);
```

### LoopRenewal

Loop-based UTXO renewal system.

#### executeLoop(stream: StreamUTXO, currentTime: number, claimAmount?: bigint): RenewalResult

Executes a loop iteration.

```typescript
const result = LoopRenewal.executeLoop(stream, currentTime);
console.log(`Loop ${result.newUTXO.loopCounter}`);
console.log(`Continue: ${result.shouldContinue}`);
```

#### estimateRemainingLoops(stream: StreamUTXO): number

Estimates remaining loop iterations.

```typescript
const remaining = LoopRenewal.estimateRemainingLoops(stream);
console.log(`${remaining} loops remaining`);
```

## Time Units

```typescript
enum TimeUnit {
  SECOND = 0,  // Per second
  MINUTE = 1,  // Per minute
  BLOCK = 2,   // Per block (~10 min)
  HOUR = 3,    // Per hour
  DAY = 4      // Per day
}
```

## Condition Flags

```typescript
enum ConditionFlag {
  ACTIVE = 0x01,      // Stream is running
  PAUSED = 0x02,      // Temporarily stopped
  DISPUTED = 0x04,    // In dispute mode
  EXPIRED = 0x08,     // Time limit reached
  SERVICE_ON = 0x10,  // Service is active
  MILESTONE_1 = 0x20, // First milestone
  MILESTONE_2 = 0x40, // Second milestone
  EMERGENCY = 0x80    // Emergency mode
}
```

## Common Patterns

### Creating a Payroll Stream

```typescript
const payroll = StreamController.createStream({
  recipient: 'employee_address',
  amount: 100000000000n, // 1000 BCH
  rate: 1902587n, // per block
  timeUnit: TimeUnit.BLOCK,
  duration: 52560 // 1 year
});
```

### Creating a Subscription

```typescript
const subscription = StreamController.createStream({
  recipient: 'service_provider',
  amount: 10000000000n,
  rate: 16666n, // per minute
  timeUnit: TimeUnit.MINUTE,
  conditions: ConditionFlag.ACTIVE | ConditionFlag.SERVICE_ON
});

// Toggle service
subscription = StreamController.toggleService(subscription, true);
```

### Creating an Escrow

```typescript
const escrow = StreamController.createStream({
  recipient: 'contractor',
  amount: 50000000000n,
  rate: 10000000000n,
  timeUnit: TimeUnit.BLOCK
});

// Complete milestone
escrow = StreamController.completeMilestone(escrow, 1);

// Claim payment
const payment = StreamController.claim(escrow, currentTime);
```

### Handling Disputes

```typescript
// Initiate dispute
stream = StreamController.dispute(stream, 'Issue description');

// Check status
if (ConditionEngine.hasCondition(stream, ConditionFlag.DISPUTED)) {
  console.log('Stream is disputed');
}

// Resolve
stream = SafetyModule.resolveDispute(stream, 'resume');
```

## Error Handling

```typescript
try {
  const result = StreamController.claim(stream, currentTime);
  console.log(`Success: ${result.claimedAmount}`);
} catch (error) {
  if (error.message.includes('Cannot claim')) {
    console.log('Stream conditions not met');
  } else if (error.message.includes('expired')) {
    console.log('Stream has expired');
  } else {
    console.error('Unexpected error:', error);
  }
}
```

## Best Practices

1. **Always validate conditions** before claiming
2. **Check expiration** before operations
3. **Handle loop limits** appropriately
4. **Use emergency keys** for dispute resolution
5. **Monitor loop counters** for efficiency
6. **Validate UTXO state** after updates
7. **Log safety events** for audit trails

## Troubleshooting

### "Cannot claim" error
- Check if stream is ACTIVE
- Verify not PAUSED or DISPUTED
- Ensure not EXPIRED
- Validate time progression

### "Stream has expired" error
- Check endTime vs currentTime
- Verify duration hasn't elapsed
- Consider extending duration

### "Invalid emergency key" error
- Verify emergency key matches
- Check signature validity
- Ensure not already in emergency mode

## Integration Example

```typescript
import {
  StreamController,
  RateEngine,
  ConditionEngine,
  TimeUnit,
  ConditionFlag
} from 'levra-contracts';

class PayrollSystem {
  async createEmployeeStream(employeeAddress: string, annualSalary: bigint) {
    const stream = StreamController.createStream({
      recipient: employeeAddress,
      amount: annualSalary,
      rate: annualSalary / 52560n, // per block
      timeUnit: TimeUnit.BLOCK,
      duration: 52560 // 1 year
    });
    
    return stream;
  }
  
  async processPayment(stream: StreamUTXO) {
    const currentTime = Math.floor(Date.now() / 1000);
    
    if (!ConditionEngine.canClaim(stream)) {
      throw new Error('Cannot process payment');
    }
    
    const claimable = RateEngine.calculateClaimable(stream, currentTime);
    
    if (claimable === 0n) {
      throw new Error('No funds available');
    }
    
    const result = StreamController.claim(stream, currentTime);
    
    return {
      amount: result.claimedAmount,
      newStream: result.newUTXO
    };
  }
}
```
