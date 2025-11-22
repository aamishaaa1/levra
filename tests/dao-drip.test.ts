/**
 * DAO Drip Funding Test
 * 
 * Demonstrates controlled drip funding for DAOs with rate limits
 * Uses Loops CHIP for continuous funding
 */

import { StreamController } from '../core/StreamController';
import { TimeUnit, ConditionFlag } from '../types/StreamUTXO';
import { RateEngine } from '../core/RateEngine';
import { LoopRenewal } from '../core/LoopRenewal';

describe('DAO Drip Funding', () => {
  test('should create DAO drip stream with rate limit', () => {
    const stream = StreamController.createStream({
      recipient: 'dao_treasury',
      amount: 1000000000000n, // 10,000 BCH
      rate: 100000000n, // 1 BCH per day
      timeUnit: TimeUnit.DAY,
      duration: 86400 * 365 // 1 year
    });
    
    expect(stream.amount).toBe(1000000000000n);
    expect(stream.rate).toBe(100000000n);
    expect(stream.timeUnit).toBe(TimeUnit.DAY);
  });
  
  test('should enforce daily rate limit', () => {
    const stream = StreamController.createStream({
      recipient: 'dao_treasury',
      amount: 1000000000000n,
      rate: 100000000n, // 1 BCH per day
      timeUnit: TimeUnit.DAY,
    });
    
    // Try to claim after 1 day
    const oneDayLater = stream.startTime + 86400;
    const claimable = RateEngine.calculateClaimable(stream, oneDayLater);
    
    expect(claimable).toBe(100000000n); // Exactly 1 BCH
    
    // Try to claim after 0.5 days
    const halfDayLater = stream.startTime + 43200;
    const claimableHalf = RateEngine.calculateClaimable(stream, halfDayLater);
    
    expect(claimableHalf).toBe(0n); // Less than 1 day, so 0 BCH
  });
  
  test('should accumulate funds over multiple days', () => {
    let stream = StreamController.createStream({
      recipient: 'dao_treasury',
      amount: 1000000000000n,
      rate: 100000000n,
      timeUnit: TimeUnit.DAY,
    });
    
    // Claim after 7 days
    const sevenDaysLater = stream.startTime + (86400 * 7);
    const result = StreamController.claim(stream, sevenDaysLater);
    
    expect(result.claimedAmount).toBe(700000000n); // 7 BCH
    expect(result.newUTXO.loopCounter).toBe(1);
  });
  
  test('should handle regular weekly claims', () => {
    let stream = StreamController.createStream({
      recipient: 'dao_treasury',
      amount: 1000000000000n,
      rate: 100000000n,
      timeUnit: TimeUnit.DAY,
    });
    
    let currentTime = stream.startTime;
    const weeklyClaims: bigint[] = [];
    
    // Claim weekly for 4 weeks
    for (let week = 0; week < 4; week++) {
      currentTime += 86400 * 7; // 1 week
      const result = StreamController.claim(stream, currentTime);
      weeklyClaims.push(result.claimedAmount);
      stream = result.newUTXO;
    }
    
    // Each week should claim 7 BCH
    expect(weeklyClaims.every(c => c === 700000000n)).toBe(true);
    expect(stream.loopCounter).toBe(4);
  });
  
  test('should estimate depletion time', () => {
    const stream = StreamController.createStream({
      recipient: 'dao_treasury',
      amount: 1000000000000n, // 10,000 BCH
      rate: 100000000n, // 1 BCH per day
      timeUnit: TimeUnit.DAY,
    });
    
    const depletionTime = RateEngine.estimateDepletion(stream);
    const expectedDepletion = stream.startTime + (86400 * 10000); // 10,000 days
    
    expect(depletionTime).toBe(expectedDepletion);
  });
  
  test('should calculate remaining loops', () => {
    const stream = StreamController.createStream({
      recipient: 'dao_treasury',
      amount: 1000000000000n,
      rate: 100000000n,
      timeUnit: TimeUnit.DAY,
    });
    
    const remainingLoops = LoopRenewal.estimateRemainingLoops(stream);
    
    // 10,000 BCH / 1 BCH per claim = 10,000 possible claims
    expect(remainingLoops).toBe(10000);
  });
  
  test('should handle partial year funding', () => {
    let stream = StreamController.createStream({
      recipient: 'dao_treasury',
      amount: 36500000000n, // 365 BCH (1 year of funding)
      rate: 100000000n, // 1 BCH per day
      timeUnit: TimeUnit.DAY,
      duration: 86400 * 365 // 1 year
    });
    
    // Claim after 6 months
    const sixMonthsLater = stream.startTime + (86400 * 182);
    const result = StreamController.claim(stream, sixMonthsLater);
    
    expect(result.claimedAmount).toBe(18200000000n); // 182 BCH
    expect(result.shouldContinue).toBe(true);
    
    stream = result.newUTXO;
    
    // Remaining should be ~183 BCH
    expect(stream.amount).toBe(18300000000n);
  });
  
  test('should stop when funds depleted', () => {
    let stream = StreamController.createStream({
      recipient: 'dao_treasury',
      amount: 500000000n, // 5 BCH
      rate: 100000000n, // 1 BCH per day
      timeUnit: TimeUnit.DAY,
    });
    
    // Claim after 5 days (should deplete)
    const fiveDaysLater = stream.startTime + (86400 * 5);
    const result = StreamController.claim(stream, fiveDaysLater);
    
    expect(result.claimedAmount).toBe(500000000n); // All 5 BCH
    expect(result.newUTXO.amount).toBe(0n);
    expect(result.shouldContinue).toBe(false);
  });
});
