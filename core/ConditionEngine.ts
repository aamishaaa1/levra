/**
 * ConditionEngine - Bitwise Condition Evaluation
 * 
 * Uses Bitwise CHIP to combine multiple conditions for complex payment rules.
 * Conditions are stored as bit flags and evaluated using bitwise operations.
 */

import { ConditionFlag, StreamUTXO } from '../types/StreamUTXO';

export class ConditionEngine {
  /**
   * Check if a specific condition is set
   * Uses bitwise AND operation
   */
  static hasCondition(stream: StreamUTXO, flag: ConditionFlag): boolean {
    return (stream.conditions & flag) !== 0;
  }
  
  /**
   * Set a condition flag
   * Uses bitwise OR operation
   */
  static setCondition(conditions: number, flag: ConditionFlag): number {
    return conditions | flag;
  }
  
  /**
   * Clear a condition flag
   * Uses bitwise AND with NOT operation
   */
  static clearCondition(conditions: number, flag: ConditionFlag): number {
    return conditions & ~flag;
  }
  
  /**
   * Toggle a condition flag
   * Uses bitwise XOR operation
   */
  static toggleCondition(conditions: number, flag: ConditionFlag): number {
    return conditions ^ flag;
  }
  
  /**
   * Check if ALL specified conditions are met
   * Uses bitwise AND to check multiple flags
   */
  static hasAllConditions(stream: StreamUTXO, ...flags: ConditionFlag[]): boolean {
    const combined = flags.reduce((acc, flag) => acc | flag, 0);
    return (stream.conditions & combined) === combined;
  }
  
  /**
   * Check if ANY of the specified conditions are met
   * Uses bitwise OR to check multiple flags
   */
  static hasAnyCondition(stream: StreamUTXO, ...flags: ConditionFlag[]): boolean {
    const combined = flags.reduce((acc, flag) => acc | flag, 0);
    return (stream.conditions & combined) !== 0;
  }
  
  /**
   * Validate stream can be claimed
   * Checks required conditions for withdrawal
   */
  static canClaim(stream: StreamUTXO): boolean {
    // Must be active
    if (!this.hasCondition(stream, ConditionFlag.ACTIVE)) {
      return false;
    }
    
    // Cannot be paused
    if (this.hasCondition(stream, ConditionFlag.PAUSED)) {
      return false;
    }
    
    // Cannot be disputed
    if (this.hasCondition(stream, ConditionFlag.DISPUTED)) {
      return false;
    }
    
    // Cannot be expired
    if (this.hasCondition(stream, ConditionFlag.EXPIRED)) {
      return false;
    }
    
    return true;
  }
  
  /**
   * Validate stream can be renewed (Loop)
   * Checks if stream is eligible for loop renewal
   */
  static canRenew(stream: StreamUTXO): boolean {
    // Must be active
    if (!this.hasCondition(stream, ConditionFlag.ACTIVE)) {
      return false;
    }
    
    // Cannot be in emergency mode
    if (this.hasCondition(stream, ConditionFlag.EMERGENCY)) {
      return false;
    }
    
    // Check loop limit
    if (stream.maxLoops && stream.loopCounter >= stream.maxLoops) {
      return false;
    }
    
    return true;
  }
  
  /**
   * Check if emergency override is active (P2S)
   */
  static isEmergency(stream: StreamUTXO): boolean {
    return this.hasCondition(stream, ConditionFlag.EMERGENCY);
  }
  
  /**
   * Validate service-based subscription
   * For pay-per-use subscriptions
   */
  static isServiceActive(stream: StreamUTXO): boolean {
    return this.hasCondition(stream, ConditionFlag.SERVICE_ON);
  }
  
  /**
   * Check milestone completion
   * For escrow and milestone-based payments
   */
  static isMilestoneReached(stream: StreamUTXO, milestone: 1 | 2): boolean {
    const flag = milestone === 1 ? ConditionFlag.MILESTONE_1 : ConditionFlag.MILESTONE_2;
    return this.hasCondition(stream, flag);
  }
  
  /**
   * Get human-readable condition status
   */
  static getConditionStatus(stream: StreamUTXO): string[] {
    const status: string[] = [];
    
    if (this.hasCondition(stream, ConditionFlag.ACTIVE)) status.push('ACTIVE');
    if (this.hasCondition(stream, ConditionFlag.PAUSED)) status.push('PAUSED');
    if (this.hasCondition(stream, ConditionFlag.DISPUTED)) status.push('DISPUTED');
    if (this.hasCondition(stream, ConditionFlag.EXPIRED)) status.push('EXPIRED');
    if (this.hasCondition(stream, ConditionFlag.SERVICE_ON)) status.push('SERVICE_ON');
    if (this.hasCondition(stream, ConditionFlag.MILESTONE_1)) status.push('MILESTONE_1');
    if (this.hasCondition(stream, ConditionFlag.MILESTONE_2)) status.push('MILESTONE_2');
    if (this.hasCondition(stream, ConditionFlag.EMERGENCY)) status.push('EMERGENCY');
    
    return status;
  }
}
