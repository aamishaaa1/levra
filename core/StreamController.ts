/**
 * StreamController - Main Stream Orchestration
 * 
 * Coordinates all stream operations and integrates all Layla CHIPs:
 * - Loops: UTXO renewal
 * - Functions: Conditional execution
 * - P2S: Emergency overrides
 * - Bitwise: Multi-condition logic
 */

import { StreamUTXO, StreamParams, StreamState, TimeUnit, ConditionFlag } from '../types/StreamUTXO';
import { RateEngine } from './RateEngine';
import { ConditionEngine } from './ConditionEngine';
import { LoopRenewal, RenewalResult } from './LoopRenewal';
import { SafetyModule } from './SafetyModule';
import * as crypto from 'crypto';

export class StreamController {
  /**
   * Initialize a new payment stream
   * Creates the initial Stream UTXO
   */
  static createStream(params: StreamParams): StreamUTXO {
    const now = Math.floor(Date.now() / 1000);
    const streamId = crypto.randomBytes(32);
    
    // Convert addresses to pubkey hashes (simplified)
    const recipientHash = this.addressToPubKeyHash(params.recipient);
    const senderHash = crypto.randomBytes(20); // In production, derive from sender
    const emergencyHash = params.emergencyKey 
      ? this.addressToPubKeyHash(params.emergencyKey)
      : senderHash;
    
    // Calculate end time if duration specified
    const endTime = params.duration 
      ? now + params.duration 
      : undefined;
    
    // Set initial conditions
    const initialConditions = params.conditions !== undefined
      ? params.conditions
      : ConditionFlag.ACTIVE;
    
    const stream: StreamUTXO = {
      amount: params.amount,
      rate: params.rate,
      timeUnit: params.timeUnit,
      startTime: now,
      lastClaim: now,
      endTime,
      loopCounter: 0,
      maxLoops: undefined,
      recipient: recipientHash,
      sender: senderHash,
      conditions: initialConditions,
      emergencyKey: emergencyHash,
      streamId,
      version: 1
    };
    
    return stream;
  }
  
  /**
   * Claim from stream
   * Executes a loop iteration with conditional checks
   */
  static claim(stream: StreamUTXO, currentTime: number, amount?: bigint): RenewalResult {
    // Function CHIP: Validate conditions before execution
    if (!ConditionEngine.canClaim(stream)) {
      throw new Error(`Cannot claim: ${ConditionEngine.getConditionStatus(stream).join(', ')}`);
    }
    
    // Check expiration
    if (RateEngine.isExpired(stream, currentTime)) {
      throw new Error('Stream has expired');
    }
    
    // Loop CHIP: Execute renewal
    return LoopRenewal.executeLoop(stream, currentTime, amount);
  }
  
  /**
   * Get current stream state
   */
  static getState(stream: StreamUTXO, currentTime: number): StreamState {
    const claimable = ConditionEngine.canClaim(stream)
      ? RateEngine.calculateClaimable(stream, currentTime)
      : 0n;
    
    return {
      streamId: stream.streamId,
      isActive: ConditionEngine.hasCondition(stream, ConditionFlag.ACTIVE),
      isPaused: ConditionEngine.hasCondition(stream, ConditionFlag.PAUSED),
      isDisputed: ConditionEngine.hasCondition(stream, ConditionFlag.DISPUTED),
      isExpired: ConditionEngine.hasCondition(stream, ConditionFlag.EXPIRED),
      remainingBalance: stream.amount,
      claimableAmount: claimable,
      loopIteration: stream.loopCounter,
      lastUpdate: stream.lastClaim
    };
  }
  
  /**
   * Pause stream
   */
  static pause(stream: StreamUTXO): StreamUTXO {
    if (!ConditionEngine.hasCondition(stream, ConditionFlag.ACTIVE)) {
      throw new Error('Stream is not active');
    }
    return LoopRenewal.pauseStream(stream);
  }
  
  /**
   * Resume stream
   */
  static resume(stream: StreamUTXO, currentTime: number): StreamUTXO {
    if (!ConditionEngine.hasCondition(stream, ConditionFlag.PAUSED)) {
      throw new Error('Stream is not paused');
    }
    return LoopRenewal.resumeStream(stream, currentTime);
  }
  
  /**
   * Update stream conditions
   * Bitwise CHIP: Modify condition flags
   */
  static updateConditions(stream: StreamUTXO, newConditions: number): StreamUTXO {
    return {
      ...stream,
      conditions: newConditions
    };
  }
  
  /**
   * Toggle service status (for subscriptions)
   */
  static toggleService(stream: StreamUTXO, active: boolean): StreamUTXO {
    const newConditions = active
      ? ConditionEngine.setCondition(stream.conditions, ConditionFlag.SERVICE_ON)
      : ConditionEngine.clearCondition(stream.conditions, ConditionFlag.SERVICE_ON);
    
    return this.updateConditions(stream, newConditions);
  }
  
  /**
   * Mark milestone as reached (for escrow)
   */
  static completeMilestone(stream: StreamUTXO, milestone: 1 | 2): StreamUTXO {
    const flag = milestone === 1 ? ConditionFlag.MILESTONE_1 : ConditionFlag.MILESTONE_2;
    const newConditions = ConditionEngine.setCondition(stream.conditions, flag);
    return this.updateConditions(stream, newConditions);
  }
  
  /**
   * Emergency override
   * P2S CHIP: Execute safety override
   */
  static emergencyOverride(
    stream: StreamUTXO,
    reason: string,
    emergencyKey: Buffer,
    newRecipient?: Buffer
  ): StreamUTXO {
    const request = SafetyModule.createOverrideRequest(
      stream.streamId,
      reason as any,
      emergencyKey,
      newRecipient
    );
    
    const result = SafetyModule.executeOverride(stream, request, emergencyKey);
    
    if (!result.success) {
      throw new Error(result.message);
    }
    
    return result.newUTXO!;
  }
  
  /**
   * Initiate dispute
   */
  static dispute(stream: StreamUTXO, reason: string): StreamUTXO {
    return SafetyModule.initiateDispute(stream, reason);
  }
  
  /**
   * Terminate stream
   */
  static terminate(stream: StreamUTXO): StreamUTXO {
    return LoopRenewal.terminateStream(stream);
  }
  
  /**
   * Helper: Convert address to pubkey hash (simplified)
   */
  private static addressToPubKeyHash(address: string): Buffer {
    // In production, use proper BCH address decoding
    return crypto.createHash('sha256').update(address).digest().slice(0, 20);
  }
  
  /**
   * Validate stream integrity
   */
  static validate(stream: StreamUTXO): boolean {
    return LoopRenewal.validateLoopState(stream);
  }
}
