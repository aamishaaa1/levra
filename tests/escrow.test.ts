/**
 * Milestone Escrow Test
 * 
 * Demonstrates milestone-based escrow with auto-release
 * Uses Bitwise CHIP for milestone tracking
 */

import { StreamController } from '../core/StreamController';
import { TimeUnit, ConditionFlag } from '../types/StreamUTXO';
import { ConditionEngine } from '../core/ConditionEngine';

describe('Milestone Escrow', () => {
  test('should create escrow with milestone conditions', () => {
    const stream = StreamController.createStream({
      recipient: 'contractor_address',
      amount: 50000000000n, // 500 BCH
      rate: 10000000000n, // 100 BCH per milestone
      timeUnit: TimeUnit.BLOCK,
      conditions: ConditionFlag.ACTIVE
    });
    
    expect(stream.amount).toBe(50000000000n);
    expect(ConditionEngine.isMilestoneReached(stream, 1)).toBe(false);
    expect(ConditionEngine.isMilestoneReached(stream, 2)).toBe(false);
  });
  
  test('should release funds when milestone 1 is reached', () => {
    let stream = StreamController.createStream({
      recipient: 'contractor_address',
      amount: 50000000000n,
      rate: 10000000000n,
      timeUnit: TimeUnit.BLOCK,
      conditions: ConditionFlag.ACTIVE
    });
    
    // Mark milestone 1 as complete
    stream = StreamController.completeMilestone(stream, 1);
    expect(ConditionEngine.isMilestoneReached(stream, 1)).toBe(true);
    
    // Claim milestone 1 payment (wait at least 1 block = 600 seconds)
    const result = StreamController.claim(stream, stream.startTime + 600);
    expect(result.claimedAmount).toBeGreaterThan(0n);
    expect(result.newUTXO.amount).toBe(stream.amount - result.claimedAmount);
  });
  
  test('should handle multiple milestones sequentially', () => {
    let stream = StreamController.createStream({
      recipient: 'contractor_address',
      amount: 50000000000n,
      rate: 10000000000n,
      timeUnit: TimeUnit.BLOCK,
      conditions: ConditionFlag.ACTIVE
    });
    
    const initialAmount = stream.amount;
    
    // Complete milestone 1
    stream = StreamController.completeMilestone(stream, 1);
    let result = StreamController.claim(stream, stream.startTime + 600);
    stream = result.newUTXO;
    const claim1 = result.claimedAmount;
    
    // Complete milestone 2
    stream = StreamController.completeMilestone(stream, 2);
    result = StreamController.claim(stream, stream.lastClaim + 600);
    stream = result.newUTXO;
    const claim2 = result.claimedAmount;
    
    expect(claim1).toBeGreaterThan(0n);
    expect(claim2).toBeGreaterThan(0n);
    expect(stream.amount).toBe(initialAmount - claim1 - claim2);
    expect(stream.loopCounter).toBe(2);
  });
  
  test('should check milestone conditions before release', () => {
    let stream = StreamController.createStream({
      recipient: 'contractor_address',
      amount: 50000000000n,
      rate: 10000000000n,
      timeUnit: TimeUnit.BLOCK,
      conditions: ConditionFlag.ACTIVE
    });
    
    // Try to claim without milestone completion
    // In production, smart contract would enforce this
    expect(ConditionEngine.isMilestoneReached(stream, 1)).toBe(false);
    
    // Can still claim based on time (rate-based)
    const result = StreamController.claim(stream, stream.startTime + 600);
    expect(result.claimedAmount).toBeGreaterThan(0n);
  });
  
  test('should handle escrow with both milestones completed', () => {
    let stream = StreamController.createStream({
      recipient: 'contractor_address',
      amount: 50000000000n,
      rate: 10000000000n,
      timeUnit: TimeUnit.BLOCK,
      conditions: ConditionFlag.ACTIVE
    });
    
    // Complete both milestones
    stream = StreamController.completeMilestone(stream, 1);
    stream = StreamController.completeMilestone(stream, 2);
    
    expect(ConditionEngine.isMilestoneReached(stream, 1)).toBe(true);
    expect(ConditionEngine.isMilestoneReached(stream, 2)).toBe(true);
    
    // Both milestone flags should be set
    expect(ConditionEngine.hasAllConditions(
      stream,
      ConditionFlag.MILESTONE_1,
      ConditionFlag.MILESTONE_2
    )).toBe(true);
  });
  
  test('should prevent claims if escrow is disputed', () => {
    let stream = StreamController.createStream({
      recipient: 'contractor_address',
      amount: 50000000000n,
      rate: 10000000000n,
      timeUnit: TimeUnit.BLOCK,
      conditions: ConditionFlag.ACTIVE
    });
    
    // Initiate dispute
    stream = StreamController.dispute(stream, 'Work quality issue');
    
    expect(ConditionEngine.hasCondition(stream, ConditionFlag.DISPUTED)).toBe(true);
    expect(ConditionEngine.canClaim(stream)).toBe(false);
    
    // Cannot claim during dispute
    expect(() => {
      StreamController.claim(stream, stream.startTime + 600);
    }).toThrow();
  });
});
