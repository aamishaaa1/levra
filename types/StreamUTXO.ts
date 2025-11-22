/**
 * Stream UTXO Type Definitions
 * 
 * Defines the core data structure for programmable money streams.
 * Each stream is a UTXO with embedded state that controls fund release.
 */

export enum TimeUnit {
  SECOND = 0,
  MINUTE = 1,
  BLOCK = 2,
  HOUR = 3,
  DAY = 4
}

export enum ConditionFlag {
  ACTIVE = 0x01,      // Stream is running
  PAUSED = 0x02,      // Temporarily stopped
  DISPUTED = 0x04,    // In dispute mode
  EXPIRED = 0x08,     // Time limit reached
  SERVICE_ON = 0x10,  // Service is active
  MILESTONE_1 = 0x20, // First milestone
  MILESTONE_2 = 0x40, // Second milestone
  EMERGENCY = 0x80    // Emergency mode
}

/**
 * Core Stream UTXO structure
 * This represents the on-chain state of a payment stream
 */
export interface StreamUTXO {
  // Financial parameters
  amount: bigint;           // Remaining balance in satoshis
  rate: bigint;             // Payment rate (sats per time unit)
  
  // Time parameters
  timeUnit: TimeUnit;       // Unit for rate calculation
  startTime: number;        // Stream start (unix timestamp or block height)
  lastClaim: number;        // Last withdrawal time
  endTime?: number;         // Optional expiration
  
  // Loop state (Loops CHIP)
  loopCounter: number;      // Current iteration count
  maxLoops?: number;        // Optional loop limit
  
  // Parties
  recipient: Buffer;        // Recipient pubkey hash (20 bytes)
  sender: Buffer;           // Sender pubkey hash (20 bytes)
  
  // Conditional logic (Bitwise CHIP)
  conditions: number;       // 8-bit flag field
  
  // Safety (P2S CHIP)
  emergencyKey: Buffer;     // Override key for disputes (20 bytes)
  
  // Metadata
  streamId: Buffer;         // Unique identifier (32 bytes)
  version: number;          // Protocol version
}

/**
 * Stream initialization parameters
 */
export interface StreamParams {
  recipient: string;        // BCH address
  amount: bigint;           // Total amount to stream
  rate: bigint;             // Rate per time unit
  timeUnit: TimeUnit;
  duration?: number;        // Optional duration limit
  emergencyKey?: string;    // Optional override key
  conditions?: number;      // Initial condition flags
}

/**
 * Claim request structure
 */
export interface ClaimRequest {
  streamId: Buffer;
  amount: bigint;           // Amount to claim
  currentTime: number;      // Current timestamp/block
  signature: Buffer;        // Recipient signature
}

/**
 * Override request (P2S emergency)
 */
export interface OverrideRequest {
  streamId: Buffer;
  reason: string;
  emergencySignature: Buffer;
  newRecipient?: Buffer;    // Optional redirect
}

/**
 * Stream state snapshot
 */
export interface StreamState {
  streamId: Buffer;
  isActive: boolean;
  isPaused: boolean;
  isDisputed: boolean;
  isExpired: boolean;
  remainingBalance: bigint;
  claimableAmount: bigint;
  loopIteration: number;
  lastUpdate: number;
}
