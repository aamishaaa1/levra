/**
 * LoopRenewal - Loop-based UTXO Renewal System
 * 
 * Implements the Loops CHIP to enable continuous streaming.
 * Each claim creates a new UTXO with updated state, forming a loop.
 */

import { StreamUTXO, ConditionFlag } from '../types/StreamUTXO';
import { ConditionEngine } from './ConditionEngine';
import { RateEngine } from './RateEngine';

export interface RenewalResult {
  newUTXO: StreamUTXO;
  claimedAmount: bigint;
  shouldContinue: boolean;
}

export class LoopRenewal {
  /**
   * Execute a loop iteration - claim and renew
   * This is the core of the streaming mechanism
   */
  static executeLoop(
    stream: StreamUTXO,
    currentTime: number,
    claimAmount?: bigint
  ): RenewalResult {
    // Validate can renew
    if (!ConditionEngine.canRenew(stream)) {
      throw new Error('Stream cannot be renewed');
    }
    
    // Calculate claimable amount
    const maxClaimable = RateEngine.calculateClaimable(stream, currentTime);
    const actualClaim = claimAmount && claimAmount <= maxClaimable 
      ? claimAmount 
      : maxClaimable;
    
    if (actualClaim === 0n) {
      throw new Error('No funds available to claim');
    }
    
    // Create renewed UTXO
    const newAmount = stream.amount - actualClaim;
    const shouldContinue = newAmount > 0n && !RateEngine.isExpired(stream, currentTime);
    
    const newUTXO: StreamUTXO = {
      ...stream,
      amount: newAmount,
      lastClaim: currentTime,
      loopCounter: stream.loopCounter + 1,
      conditions: shouldContinue 
        ? stream.conditions 
        : ConditionEngine.setCondition(stream.conditions, ConditionFlag.EXPIRED)
    };
    
    return {
      newUTXO,
      claimedAmount: actualClaim,
      shouldContinue
    };
  }
  
  /**
   * Pause stream (stop loop)
   * Sets PAUSED flag to prevent further claims
   */
  static pauseStream(stream: StreamUTXO): StreamUTXO {
    return {
      ...stream,
      conditions: ConditionEngine.setCondition(
        ConditionEngine.clearCondition(stream.conditions, ConditionFlag.ACTIVE),
        ConditionFlag.PAUSED
      )
    };
  }
  
  /**
   * Resume stream (restart loop)
   * Clears PAUSED flag and sets ACTIVE
   */
  static resumeStream(stream: StreamUTXO, currentTime: number): StreamUTXO {
    return {
      ...stream,
      lastClaim: currentTime, // Reset claim time to prevent back-claiming
      conditions: ConditionEngine.setCondition(
        ConditionEngine.clearCondition(stream.conditions, ConditionFlag.PAUSED),
        ConditionFlag.ACTIVE
      )
    };
  }
  
  /**
   * Terminate stream (end loop)
   * Marks stream as expired and inactive
   */
  static terminateStream(stream: StreamUTXO): StreamUTXO {
    return {
      ...stream,
      conditions: ConditionEngine.setCondition(
        ConditionEngine.clearCondition(stream.conditions, ConditionFlag.ACTIVE),
        ConditionFlag.EXPIRED
      )
    };
  }
  
  /**
   * Calculate loop efficiency
   * Returns percentage of successful loops vs max loops
   */
  static calculateEfficiency(stream: StreamUTXO): number {
    if (!stream.maxLoops || stream.maxLoops === 0) {
      return 100;
    }
    return (stream.loopCounter / stream.maxLoops) * 100;
  }
  
  /**
   * Estimate remaining loops
   */
  static estimateRemainingLoops(stream: StreamUTXO): number {
    if (stream.rate === 0n) {
      return 0;
    }
    
    const remainingAmount = stream.amount;
    const loopsFromBalance = Number(remainingAmount / stream.rate);
    
    if (stream.maxLoops) {
      const loopsFromLimit = stream.maxLoops - stream.loopCounter;
      return Math.min(loopsFromBalance, loopsFromLimit);
    }
    
    return loopsFromBalance;
  }
  
  /**
   * Validate loop state integrity
   * Ensures loop counter and conditions are consistent
   */
  static validateLoopState(stream: StreamUTXO): boolean {
    // Check loop counter is non-negative
    if (stream.loopCounter < 0) {
      return false;
    }
    
    // Check loop counter doesn't exceed max
    if (stream.maxLoops && stream.loopCounter > stream.maxLoops) {
      return false;
    }
    
    // Check amount is non-negative
    if (stream.amount < 0n) {
      return false;
    }
    
    // Check lastClaim is not in future
    const now = Math.floor(Date.now() / 1000);
    if (stream.lastClaim > now + 600) { // Allow 10 min tolerance
      return false;
    }
    
    return true;
  }
}
