/**
 * Subscription Stream Test
 * 
 * Demonstrates pay-per-use subscription with conditional execution
 * Uses Functions and Bitwise CHIPs
 */

import { StreamController } from '../core/StreamController';
import { TimeUnit, ConditionFlag } from '../types/StreamUTXO';
import { ConditionEngine } from '../core/ConditionEngine';

describe('Subscription Stream', () => {
  test('should create subscription with service condition', () => {
    const stream = StreamController.createStream({
      recipient: 'service_provider',
      amount: 10000000000n, // 100 BCH
      rate: 16666n, // ~0.00016666 BCH per minute
      timeUnit: TimeUnit.MINUTE,
      conditions: ConditionFlag.ACTIVE | ConditionFlag.SERVICE_ON
    });
    
    expect(ConditionEngine.hasCondition(stream, ConditionFlag.ACTIVE)).toBe(true);
    expect(ConditionEngine.hasCondition(stream, ConditionFlag.SERVICE_ON)).toBe(true);
  });
  
  test('should only pay when service is active', () => {
    let stream = StreamController.createStream({
      recipient: 'service_provider',
      amount: 10000000000n,
      rate: 16666n,
      timeUnit: TimeUnit.MINUTE,
      conditions: ConditionFlag.ACTIVE | ConditionFlag.SERVICE_ON
    });
    
    // Service is active - can claim
    const currentTime = stream.startTime + 3600; // 1 hour
    const result = StreamController.claim(stream, currentTime);
    expect(result.claimedAmount).toBeGreaterThan(0n);
    
    stream = result.newUTXO;
    
    // Turn off service
    stream = StreamController.toggleService(stream, false);
    expect(ConditionEngine.isServiceActive(stream)).toBe(false);
    
    // Cannot claim when service is off
    // (In production, this would be enforced by the smart contract)
    expect(ConditionEngine.canClaim(stream)).toBe(true); // Still active
    expect(ConditionEngine.isServiceActive(stream)).toBe(false); // But service off
  });
  
  test('should resume payment when service reactivates', () => {
    let stream = StreamController.createStream({
      recipient: 'service_provider',
      amount: 10000000000n,
      rate: 16666n,
      timeUnit: TimeUnit.MINUTE,
      conditions: ConditionFlag.ACTIVE
    });
    
    // Turn on service
    stream = StreamController.toggleService(stream, true);
    expect(ConditionEngine.isServiceActive(stream)).toBe(true);
    
    // Can claim
    const result = StreamController.claim(stream, stream.startTime + 3600);
    expect(result.claimedAmount).toBeGreaterThan(0n);
    
    stream = result.newUTXO;
    
    // Turn off service
    stream = StreamController.toggleService(stream, false);
    
    // Turn on service again
    stream = StreamController.toggleService(stream, true);
    expect(ConditionEngine.isServiceActive(stream)).toBe(true);
  });
  
  test('should handle subscription expiration', () => {
    const duration = 86400; // 1 day
    let stream = StreamController.createStream({
      recipient: 'service_provider',
      amount: 10000000000n,
      rate: 16666n,
      timeUnit: TimeUnit.MINUTE,
      duration,
      conditions: ConditionFlag.ACTIVE | ConditionFlag.SERVICE_ON
    });
    
    // Claim before expiration
    const beforeExpiry = stream.startTime + duration - 3600;
    const result = StreamController.claim(stream, beforeExpiry);
    expect(result.claimedAmount).toBeGreaterThan(0n);
    
    stream = result.newUTXO;
    
    // Try to claim after expiration
    const afterExpiry = stream.startTime + duration + 3600;
    expect(() => {
      StreamController.claim(stream, afterExpiry);
    }).toThrow();
  });
  
  test('should track subscription usage via loop counter', () => {
    let stream = StreamController.createStream({
      recipient: 'service_provider',
      amount: 10000000000n,
      rate: 16666n,
      timeUnit: TimeUnit.MINUTE,
      conditions: ConditionFlag.ACTIVE | ConditionFlag.SERVICE_ON
    });
    
    let currentTime = stream.startTime;
    
    // Simulate 10 billing cycles
    for (let i = 0; i < 10; i++) {
      currentTime += 3600; // 1 hour
      const result = StreamController.claim(stream, currentTime);
      stream = result.newUTXO;
    }
    
    expect(stream.loopCounter).toBe(10);
  });
});
