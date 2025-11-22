/**
 * Payroll Stream Test
 * 
 * Demonstrates continuous payroll streaming using Loops CHIP
 */

import { StreamController } from '../core/StreamController';
import { TimeUnit, ConditionFlag } from '../types/StreamUTXO';
import { UTXOManager } from '../utils/utxoManager';

describe('Payroll Stream', () => {
  let utxoManager: UTXOManager;
  
  beforeEach(() => {
    utxoManager = new UTXOManager();
  });
  
  test('should create continuous payroll stream', () => {
    // Create stream: 1000 BCH over 1 year, paid per block
    const stream = StreamController.createStream({
      recipient: 'employee_address',
      amount: 100000000000n, // 1000 BCH in satoshis
      rate: 1902587n, // ~0.019 BCH per block
      timeUnit: TimeUnit.BLOCK,
      duration: 52560 // ~1 year in blocks
    });
    
    expect(stream.amount).toBe(100000000000n);
    expect(stream.rate).toBe(1902587n);
    expect(stream.loopCounter).toBe(0);
    expect(stream.conditions & ConditionFlag.ACTIVE).toBeTruthy();
  });
  
  test('should claim salary after 100 blocks', () => {
    const stream = StreamController.createStream({
      recipient: 'employee_address',
      amount: 100000000000n,
      rate: 1902587n,
      timeUnit: TimeUnit.BLOCK,
    });
    
    // Simulate 100 blocks passed (60000 seconds = 100 * 600)
    const currentTime = stream.startTime + 60000;
    
    // Claim funds
    const result = StreamController.claim(stream, currentTime);
    
    expect(result.claimedAmount).toBeGreaterThan(0n);
    expect(result.newUTXO.loopCounter).toBe(1);
    expect(result.newUTXO.amount).toBe(stream.amount - result.claimedAmount);
    expect(result.shouldContinue).toBe(true);
  });
  
  test('should handle multiple claims (loop iterations)', () => {
    let stream = StreamController.createStream({
      recipient: 'employee_address',
      amount: 100000000000n,
      rate: 1902587n,
      timeUnit: TimeUnit.BLOCK,
    });
    
    let currentTime = stream.startTime;
    const claims: bigint[] = [];
    
    // Simulate 5 claims over time
    for (let i = 0; i < 5; i++) {
      currentTime += 60000; // 100 blocks
      
      const result = StreamController.claim(stream, currentTime);
      claims.push(result.claimedAmount);
      stream = result.newUTXO;
    }
    
    // Verify loop progression
    expect(stream.loopCounter).toBe(5);
    expect(claims.length).toBe(5);
    expect(claims.every(c => c > 0n)).toBe(true);
  });
  
  test('should pause and resume payroll', () => {
    let stream = StreamController.createStream({
      recipient: 'employee_address',
      amount: 100000000000n,
      rate: 1902587n,
      timeUnit: TimeUnit.BLOCK,
    });
    
    // Pause stream
    stream = StreamController.pause(stream);
    expect(stream.conditions & ConditionFlag.PAUSED).toBeTruthy();
    expect(stream.conditions & ConditionFlag.ACTIVE).toBeFalsy();
    
    // Cannot claim while paused
    const currentTime = stream.startTime + 60000;
    expect(() => {
      StreamController.claim(stream, currentTime);
    }).toThrow();
    
    // Resume stream
    stream = StreamController.resume(stream, currentTime);
    expect(stream.conditions & ConditionFlag.PAUSED).toBeFalsy();
    expect(stream.conditions & ConditionFlag.ACTIVE).toBeTruthy();
    
    // Can claim after resume
    const result = StreamController.claim(stream, currentTime + 60000);
    expect(result.claimedAmount).toBeGreaterThan(0n);
  });
  
  test('should terminate payroll stream', () => {
    let stream = StreamController.createStream({
      recipient: 'employee_address',
      amount: 100000000000n,
      rate: 1902587n,
      timeUnit: TimeUnit.BLOCK,
    });
    
    // Terminate stream
    stream = StreamController.terminate(stream);
    
    expect(stream.conditions & ConditionFlag.ACTIVE).toBeFalsy();
    expect(stream.conditions & ConditionFlag.EXPIRED).toBeTruthy();
    
    // Cannot claim after termination
    expect(() => {
      StreamController.claim(stream, stream.startTime + 60000);
    }).toThrow();
  });
});
