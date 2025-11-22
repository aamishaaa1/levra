/**
 * Emergency Override Test
 * 
 * Demonstrates P2S emergency override and dispute resolution
 * Uses P2S CHIP for safety mechanisms
 */

import { StreamController } from '../core/StreamController';
import { TimeUnit, ConditionFlag } from '../types/StreamUTXO';
import { SafetyModule, OverrideReason } from '../core/SafetyModule';
import { ConditionEngine } from '../core/ConditionEngine';
import * as crypto from 'crypto';

describe('Emergency Override (P2S)', () => {
  test('should create stream with emergency key', () => {
    const stream = StreamController.createStream({
      recipient: 'recipient_address',
      amount: 10000000000n,
      rate: 100000000n,
      timeUnit: TimeUnit.DAY,
      emergencyKey: 'emergency_address'
    });
    
    expect(stream.emergencyKey).toBeDefined();
    expect(stream.emergencyKey.length).toBe(20);
  });
  
  test('should execute emergency override', () => {
    let stream = StreamController.createStream({
      recipient: 'recipient_address',
      amount: 10000000000n,
      rate: 100000000n,
      timeUnit: TimeUnit.DAY,
      emergencyKey: 'emergency_address'
    });
    
    const newRecipient = crypto.randomBytes(20);
    
    // Execute override
    stream = StreamController.emergencyOverride(
      stream,
      OverrideReason.DISPUTE,
      stream.emergencyKey,
      newRecipient
    );
    
    expect(ConditionEngine.hasCondition(stream, ConditionFlag.EMERGENCY)).toBe(true);
    expect(stream.recipient).toEqual(newRecipient);
  });
  
  test('should initiate and resolve dispute', () => {
    let stream = StreamController.createStream({
      recipient: 'recipient_address',
      amount: 10000000000n,
      rate: 100000000n,
      timeUnit: TimeUnit.DAY,
    });
    
    // Initiate dispute
    stream = StreamController.dispute(stream, 'Payment disagreement');
    
    expect(ConditionEngine.hasCondition(stream, ConditionFlag.DISPUTED)).toBe(true);
    expect(ConditionEngine.canClaim(stream)).toBe(false);
    
    // Resolve dispute - resume stream
    stream = SafetyModule.resolveDispute(stream, 'resume');
    
    expect(ConditionEngine.hasCondition(stream, ConditionFlag.DISPUTED)).toBe(false);
    expect(ConditionEngine.hasCondition(stream, ConditionFlag.ACTIVE)).toBe(true);
  });
  
  test('should redirect funds during dispute resolution', () => {
    let stream = StreamController.createStream({
      recipient: 'recipient_address',
      amount: 10000000000n,
      rate: 100000000n,
      timeUnit: TimeUnit.DAY,
    });
    
    const originalRecipient = stream.recipient;
    
    // Initiate dispute
    stream = SafetyModule.initiateDispute(stream, 'Fraud detected');
    
    // Resolve by redirecting to new recipient
    const newRecipient = crypto.randomBytes(20);
    stream = SafetyModule.resolveDispute(stream, 'redirect', newRecipient);
    
    expect(stream.recipient).toEqual(newRecipient);
    expect(stream.recipient).not.toEqual(originalRecipient);
  });
  
  test('should execute kill switch', () => {
    let stream = StreamController.createStream({
      recipient: 'recipient_address',
      amount: 10000000000n,
      rate: 100000000n,
      timeUnit: TimeUnit.DAY,
    });
    
    const originalSender = stream.sender;
    
    // Execute kill switch
    stream = SafetyModule.killSwitch(stream);
    
    // Funds should be returned to sender
    expect(stream.recipient).toEqual(originalSender);
    expect(ConditionEngine.hasCondition(stream, ConditionFlag.EMERGENCY)).toBe(true);
    expect(ConditionEngine.hasCondition(stream, ConditionFlag.EXPIRED)).toBe(true);
  });
  
  test('should prevent override when already in emergency', () => {
    let stream = StreamController.createStream({
      recipient: 'recipient_address',
      amount: 10000000000n,
      rate: 100000000n,
      timeUnit: TimeUnit.DAY,
    });
    
    // First override
    stream = StreamController.emergencyOverride(
      stream,
      OverrideReason.EMERGENCY,
      stream.emergencyKey
    );
    
    // Check cannot override again
    expect(SafetyModule.canOverride(stream)).toBe(false);
  });
  
  test('should refund to sender on mutual cancellation', () => {
    let stream = StreamController.createStream({
      recipient: 'recipient_address',
      amount: 10000000000n,
      rate: 100000000n,
      timeUnit: TimeUnit.DAY,
    });
    
    const originalSender = stream.sender;
    const originalAmount = stream.amount;
    
    // Refund to sender
    stream = SafetyModule.refundToSender(stream);
    
    expect(stream.recipient).toEqual(originalSender);
    expect(stream.amount).toBe(originalAmount);
    expect(ConditionEngine.hasCondition(stream, ConditionFlag.EXPIRED)).toBe(true);
  });
  
  test('should handle fraud detection override', () => {
    let stream = StreamController.createStream({
      recipient: 'recipient_address',
      amount: 10000000000n,
      rate: 100000000n,
      timeUnit: TimeUnit.DAY,
      emergencyKey: 'emergency_address'
    });
    
    // Detect fraud and override
    const request = SafetyModule.createOverrideRequest(
      stream.streamId,
      OverrideReason.FRAUD,
      stream.emergencyKey,
      stream.sender // Return to sender
    );
    
    const result = SafetyModule.executeOverride(stream, request, stream.emergencyKey);
    
    expect(result.success).toBe(true);
    expect(result.newUTXO).toBeDefined();
    expect(result.newUTXO!.recipient).toEqual(stream.sender);
  });
  
  test('should log safety events', () => {
    const stream = StreamController.createStream({
      recipient: 'recipient_address',
      amount: 10000000000n,
      rate: 100000000n,
      timeUnit: TimeUnit.DAY,
    });
    
    // This would log to audit trail in production
    expect(() => {
      SafetyModule.logSafetyEvent(
        stream.streamId,
        'DISPUTE_INITIATED',
        'Payment disagreement between parties'
      );
    }).not.toThrow();
  });
});
