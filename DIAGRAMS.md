# Levra System Diagrams

## 1. Stream UTXO Structure

```
┌─────────────────────────────────────────────────────────────┐
│                      Stream UTXO                            │
├─────────────────────────────────────────────────────────────┤
│  Financial Parameters:                                      │
│  ├─ amount: 1000 BCH (remaining balance)                   │
│  └─ rate: 0.01 BCH per block                               │
├─────────────────────────────────────────────────────────────┤
│  Time Parameters:                                           │
│  ├─ timeUnit: BLOCK (0-4)                                  │
│  ├─ startTime: 1700000000                                  │
│  ├─ lastClaim: 1700060000                                  │
│  └─ endTime: 1731536000 (optional)                         │
├─────────────────────────────────────────────────────────────┤
│  Loop State (Loops CHIP):                                   │
│  ├─ loopCounter: 42                                        │
│  └─ maxLoops: 1000 (optional)                              │
├─────────────────────────────────────────────────────────────┤
│  Parties:                                                   │
│  ├─ recipient: <20 byte pubkey hash>                       │
│  ├─ sender: <20 byte pubkey hash>                          │
│  └─ emergencyKey: <20 byte pubkey hash>                    │
├─────────────────────────────────────────────────────────────┤
│  Conditions (Bitwise CHIP):                                 │
│  └─ flags: 0x11 (ACTIVE | SERVICE_ON)                      │
├─────────────────────────────────────────────────────────────┤
│  Metadata:                                                  │
│  ├─ streamId: <32 byte unique ID>                          │
│  └─ version: 1                                             │
└─────────────────────────────────────────────────────────────┘
```

## 2. Loop Renewal Flow (Loops CHIP)

```
┌──────────────┐
│ Stream UTXO  │
│ Loop: 0      │
│ Amount: 1000 │
└──────┬───────┘
       │
       │ Recipient claims 10 BCH
       ▼
┌──────────────┐
│ Transaction  │
│ ├─ Input: Stream UTXO (loop 0)
│ ├─ Output 1: 10 BCH to recipient
│ └─ Output 2: New Stream UTXO (loop 1, amount 990)
└──────┬───────┘
       │
       ▼
┌──────────────┐
│ Stream UTXO  │
│ Loop: 1      │
│ Amount: 990  │
└──────┬───────┘
       │
       │ Recipient claims 10 BCH
       ▼
┌──────────────┐
│ Stream UTXO  │
│ Loop: 2      │
│ Amount: 980  │
└──────────────┘
       ⋮
   (continues)
```

## 3. Condition Flags (Bitwise CHIP)

```
Bit Position:  7    6    5    4    3    2    1    0
              ┌────┬────┬────┬────┬────┬────┬────┬────┐
Condition:    │EMG │MIL2│MIL1│SVC │EXP │DIS │PAU │ACT │
              └────┴────┴────┴────┴────┴────┴────┴────┘
Hex Value:     0x80 0x40 0x20 0x10 0x08 0x04 0x02 0x01

Legend:
  ACT = ACTIVE      - Stream is running
  PAU = PAUSED      - Temporarily stopped
  DIS = DISPUTED    - In dispute mode
  EXP = EXPIRED     - Time limit reached
  SVC = SERVICE_ON  - Service is active
  MIL1 = MILESTONE_1 - First milestone
  MIL2 = MILESTONE_2 - Second milestone
  EMG = EMERGENCY   - Emergency mode

Examples:
  0x01 = ACTIVE only
  0x11 = ACTIVE + SERVICE_ON
  0x05 = ACTIVE + DISPUTED (invalid - cannot claim)
  0x81 = ACTIVE + EMERGENCY
```

## 4. Claim Flow with Conditional Checks

```
┌─────────────────┐
│  Claim Request  │
└────────┬────────┘
         │
         ▼
┌─────────────────────────────────────┐
│  ConditionEngine.canClaim()         │
│  (Bitwise CHIP)                     │
│  ├─ Check ACTIVE (0x01) = 1         │
│  ├─ Check PAUSED (0x02) = 0         │
│  ├─ Check DISPUTED (0x04) = 0       │
│  └─ Check EXPIRED (0x08) = 0        │
└────────┬────────────────────────────┘
         │ ✓ Conditions met
         ▼
┌─────────────────────────────────────┐
│  RateEngine.calculateClaimable()    │
│  (Functions CHIP)                   │
│  ├─ elapsed = currentTime - lastClaim│
│  ├─ units = elapsed / timeUnit      │
│  └─ claimable = rate * units        │
└────────┬────────────────────────────┘
         │ claimable = 10 BCH
         ▼
┌─────────────────────────────────────┐
│  LoopRenewal.executeLoop()          │
│  (Loops CHIP)                       │
│  ├─ newAmount = amount - claimable  │
│  ├─ loopCounter++                   │
│  └─ Create new UTXO                 │
└────────┬────────────────────────────┘
         │
         ▼
┌─────────────────┐
│  Return Result  │
│  ├─ claimedAmount: 10 BCH           │
│  ├─ newUTXO: updated stream         │
│  └─ shouldContinue: true            │
└─────────────────┘
```

## 5. Emergency Override Flow (P2S CHIP)

```
┌──────────────────┐
│  Normal Stream   │
│  ACTIVE          │
└────────┬─────────┘
         │
         │ Dispute occurs
         ▼
┌──────────────────────────────────────┐
│  SafetyModule.initiateDispute()      │
│  ├─ Set DISPUTED flag (0x04)         │
│  └─ Clear ACTIVE flag (0x01)         │
└────────┬─────────────────────────────┘
         │
         ▼
┌──────────────────┐
│  Disputed Stream │
│  DISPUTED        │
│  (frozen)        │
└────────┬─────────┘
         │
         │ Emergency key intervenes
         ▼
┌──────────────────────────────────────┐
│  SafetyModule.executeOverride()      │
│  (P2S CHIP)                          │
│  ├─ Verify emergency key signature   │
│  ├─ Set EMERGENCY flag (0x80)        │
│  └─ Redirect to new recipient        │
└────────┬─────────────────────────────┘
         │
         ▼
┌──────────────────┐
│  Resolved Stream │
│  EMERGENCY       │
│  New recipient   │
└──────────────────┘
```

## 6. Use Case: Streaming Payroll

```
Time:     0        100       200       300       400  (blocks)
          │         │         │         │         │
Stream:   ├─────────┼─────────┼─────────┼─────────┤
          │         │         │         │         │
Balance:  1000 BCH  990 BCH   980 BCH   970 BCH   960 BCH
          │         │         │         │         │
Claims:   │    10 BCH    10 BCH    10 BCH    10 BCH
          │         ▼         ▼         ▼         ▼
Employee: └─────────●─────────●─────────●─────────●

Loop:     0         1         2         3         4
```

## 7. Use Case: Pay-per-Use Subscription

```
Time:        0    1hr   2hr   3hr   4hr   5hr   6hr
             │     │     │     │     │     │     │
Service:     ON    ON    OFF   OFF   ON    ON    ON
             │     │     │     │     │     │     │
Conditions:  0x11  0x11  0x01  0x01  0x11  0x11  0x11
             │     │     │     │     │     │     │
Claims:      │  ✓  │  ✗  │  ✗  │  ✓  │  ✓  │  ✓  │
             │     ▼     │     │     ▼     ▼     ▼
Provider:    └─────●─────┴─────┴─────●─────●─────●

Legend:
  0x11 = ACTIVE + SERVICE_ON (can claim)
  0x01 = ACTIVE only (cannot claim - service off)
  ✓ = Claim allowed
  ✗ = Claim blocked
```

## 8. Use Case: Milestone Escrow

```
┌─────────────────────────────────────────────────────────┐
│  Project Escrow: 500 BCH                                │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  Milestone 1: Design Phase                             │
│  ├─ Condition: MILESTONE_1 (0x20)                      │
│  ├─ Amount: 100 BCH                                    │
│  └─ Status: ✓ Complete                                 │
│       │                                                 │
│       └──> Claimed: 100 BCH                            │
│                                                         │
│  Milestone 2: Development Phase                        │
│  ├─ Condition: MILESTONE_2 (0x40)                      │
│  ├─ Amount: 200 BCH                                    │
│  └─ Status: ✓ Complete                                 │
│       │                                                 │
│       └──> Claimed: 200 BCH                            │
│                                                         │
│  Milestone 3: Deployment Phase                         │
│  ├─ Condition: Time-based                              │
│  ├─ Amount: 200 BCH                                    │
│  └─ Status: ⏳ In Progress                             │
│                                                         │
│  Remaining: 200 BCH                                    │
└─────────────────────────────────────────────────────────┘
```

## 9. System Architecture

```
┌─────────────────────────────────────────────────────────┐
│                   Application Layer                     │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐ │
│  │   Payroll    │  │ Subscription │  │    Escrow    │ │
│  │    System    │  │   Manager    │  │   Manager    │ │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘ │
└─────────┼──────────────────┼──────────────────┼─────────┘
          │                  │                  │
          └──────────────────┼──────────────────┘
                             │
┌────────────────────────────┼─────────────────────────────┐
│                   StreamController                       │
│                  (Main Orchestration)                    │
└────────────────────────────┬─────────────────────────────┘
                             │
          ┌──────────────────┼──────────────────┐
          │                  │                  │
┌─────────▼─────────┐ ┌─────▼──────┐ ┌────────▼────────┐
│   RateEngine      │ │ Condition  │ │  LoopRenewal    │
│  (Functions CHIP) │ │   Engine   │ │  (Loops CHIP)   │
│                   │ │ (Bitwise)  │ │                 │
└───────────────────┘ └────────────┘ └─────────────────┘
                             │
                    ┌────────▼────────┐
                    │  SafetyModule   │
                    │   (P2S CHIP)    │
                    └─────────────────┘
                             │
┌────────────────────────────┼─────────────────────────────┐
│                      UTXO Layer                          │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐ │
│  │ ScriptBuilder│  │ UTXOManager  │  │  Blockchain  │ │
│  └──────────────┘  └──────────────┘  └──────────────┘ │
└──────────────────────────────────────────────────────────┘
```

## 10. State Transition Diagram

```
                    ┌─────────────┐
                    │   CREATED   │
                    │  (ACTIVE)   │
                    └──────┬──────┘
                           │
              ┌────────────┼────────────┐
              │            │            │
              ▼            ▼            ▼
       ┌──────────┐ ┌──────────┐ ┌──────────┐
       │  PAUSED  │ │ CLAIMING │ │ DISPUTED │
       │          │ │  (Loop)  │ │          │
       └────┬─────┘ └────┬─────┘ └────┬─────┘
            │            │            │
            │            ▼            │
            │     ┌──────────┐       │
            │     │ RENEWED  │       │
            │     │ (Loop+1) │       │
            │     └────┬─────┘       │
            │          │             │
            └──────────┼─────────────┘
                       │
                       ▼
              ┌─────────────────┐
              │    EMERGENCY    │
              │  or  EXPIRED    │
              └─────────────────┘
```

