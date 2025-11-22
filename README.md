# Levra - Programmable Money Streams on Bitcoin Cash

## Overview

Levra is a non-custodial protocol for programmable payment streams on Bitcoin Cash, leveraging the Layla CHIPs upgrade (Loops, P2S, Functions, Bitwise) to enable:

- **Streaming payroll** - Money flows per second/minute/block
- **Pay-per-use subscriptions** - Pay only while service is active
- **Milestone-based escrow** - Auto-release when conditions are met
- **Drip funding** - For grants & DAOs
- **Smart invoices** - With timeouts and conditional discounts

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Stream UTXO                          │
│  ┌──────────────────────────────────────────────────┐  │
│  │  Amount: 1000 BCH                                │  │
│  │  Rate: 0.01 BCH/block                            │  │
│  │  Recipient: <pubkey>                             │  │
│  │  Conditions: [active, milestone_met]             │  │
│  └──────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
                         │
         ┌───────────────┼───────────────┐
         │               │               │
    ┌────▼────┐    ┌────▼────┐    ┌────▼────┐
    │  Loop   │    │Function │    │  P2S    │
    │ Renewal │    │Condition│    │Override │
    └─────────┘    └─────────┘    └─────────┘
```

## Layla CHIPs Integration

### 1. Loops - UTXO Renewal
Enables continuous streaming by automatically renewing the UTXO after each payment cycle.

### 2. Functions - Conditional Execution
Validates conditions before releasing funds (service active, milestone reached, etc.).

### 3. P2S (Pay-to-Script) - Safety Override
Provides emergency kill-switch and dispute resolution mechanisms.

### 4. Bitwise - Multi-Condition Logic
Combines multiple conditions using bitwise operations for complex payment rules.

## Project Structure

```
contracts/
├── core/
│   ├── StreamController.ts      # Main stream orchestration
│   ├── RateEngine.ts            # Payment rate calculations
│   ├── ConditionEngine.ts       # Bitwise condition evaluation
│   ├── SafetyModule.ts          # P2S emergency overrides
│   └── LoopRenewal.ts           # Loop-based UTXO renewal
├── scripts/
│   ├── StreamInit.cash          # Stream initialization script
│   ├── StreamWithdraw.cash      # Withdrawal with conditions
│   ├── StreamRenew.cash         # Loop renewal script
│   └── EmergencyOverride.cash   # P2S safety override
├── types/
│   └── StreamUTXO.ts            # UTXO format schema
├── tests/
│   ├── payroll.test.ts          # Continuous payroll stream
│   ├── subscription.test.ts     # Conditional subscription
│   ├── escrow.test.ts           # Milestone-based escrow
│   ├── dao-drip.test.ts         # DAO drip funding
│   └── override.test.ts         # P2S dispute mode
└── utils/
    ├── scriptBuilder.ts         # Script construction helpers
    └── utxoManager.ts           # UTXO management utilities
```

## Quick Start

```bash
cd contracts
npm install
npm test
```

## Use Cases

### 1. Streaming Payroll
```typescript
const payroll = await createStream({
  recipient: employeePubKey,
  rate: { amount: 0.01, unit: 'per_block' },
  duration: 52560, // ~1 year in blocks
  conditions: ['employment_active']
});
```

### 2. Pay-per-Use Subscription
```typescript
const subscription = await createStream({
  recipient: servicePubKey,
  rate: { amount: 0.001, unit: 'per_minute' },
  conditions: ['service_active', 'payment_current']
});
```

### 3. Milestone Escrow
```typescript
const escrow = await createStream({
  recipient: contractorPubKey,
  milestones: [
    { condition: 'milestone_1', amount: 10 },
    { condition: 'milestone_2', amount: 15 },
    { condition: 'milestone_3', amount: 25 }
  ]
});
```

## License

MIT
