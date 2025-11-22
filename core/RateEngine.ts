/**
 * RateEngine - Payment Rate Calculations
 * 
 * Handles time-based payment calculations for streaming money.
 * Supports per-second, per-minute, per-block, per-hour, and per-day rates.
 */

import { StreamUTXO, TimeUnit } from '../types/StreamUTXO';

export class RateEngine {
  // Average BCH block time in seconds
  private static readonly BLOCK_TIME = 600;
  
  /**
   * Calculate claimable amount based on elapsed time
   * Uses Loops CHIP to track iterations
   */
  static calculateClaimable(stream: StreamUTXO, currentTime: number): bigint {
    const elapsed = currentTime - stream.lastClaim;
    
    if (elapsed <= 0) {
      return 0n;
    }
    
    // Convert elapsed time to payment units
    const units = this.convertToUnits(elapsed, stream.timeUnit);
    
    // Calculate raw claimable amount
    const claimable = stream.rate * BigInt(units);
    
    // Cap at remaining balance
    return claimable > stream.amount ? stream.amount : claimable;
  }
  
  /**
   * Convert time difference to payment units
   */
  private static convertToUnits(elapsed: number, unit: TimeUnit): number {
    switch (unit) {
      case TimeUnit.SECOND:
        return elapsed;
      case TimeUnit.MINUTE:
        return Math.floor(elapsed / 60);
      case TimeUnit.BLOCK:
        return Math.floor(elapsed / this.BLOCK_TIME);
      case TimeUnit.HOUR:
        return Math.floor(elapsed / 3600);
      case TimeUnit.DAY:
        return Math.floor(elapsed / 86400);
      default:
        throw new Error(`Unknown time unit: ${unit}`);
    }
  }
  
  /**
   * Calculate total stream duration in seconds
   */
  static calculateDuration(stream: StreamUTXO): number {
    if (!stream.endTime) {
      return Infinity;
    }
    return stream.endTime - stream.startTime;
  }
  
  /**
   * Check if stream has expired
   */
  static isExpired(stream: StreamUTXO, currentTime: number): boolean {
    if (!stream.endTime) {
      return false;
    }
    return currentTime >= stream.endTime;
  }
  
  /**
   * Calculate remaining time in seconds
   */
  static remainingTime(stream: StreamUTXO, currentTime: number): number {
    if (!stream.endTime) {
      return Infinity;
    }
    const remaining = stream.endTime - currentTime;
    return remaining > 0 ? remaining : 0;
  }
  
  /**
   * Estimate when stream will be depleted
   */
  static estimateDepletion(stream: StreamUTXO): number {
    if (stream.rate === 0n) {
      return Infinity;
    }
    
    const remainingUnits = Number(stream.amount / stream.rate);
    const secondsPerUnit = this.unitsToSeconds(1, stream.timeUnit);
    
    return stream.lastClaim + (remainingUnits * secondsPerUnit);
  }
  
  /**
   * Convert payment units to seconds
   */
  private static unitsToSeconds(units: number, unit: TimeUnit): number {
    switch (unit) {
      case TimeUnit.SECOND:
        return units;
      case TimeUnit.MINUTE:
        return units * 60;
      case TimeUnit.BLOCK:
        return units * this.BLOCK_TIME;
      case TimeUnit.HOUR:
        return units * 3600;
      case TimeUnit.DAY:
        return units * 86400;
      default:
        throw new Error(`Unknown time unit: ${unit}`);
    }
  }
  
  /**
   * Calculate effective rate per second
   */
  static ratePerSecond(stream: StreamUTXO): number {
    const secondsPerUnit = this.unitsToSeconds(1, stream.timeUnit);
    return Number(stream.rate) / secondsPerUnit;
  }
}
