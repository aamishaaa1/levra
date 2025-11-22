/**
 * SafetyModule - P2S Emergency Override System
 * 
 * Implements Pay-to-Script (P2S) safety mechanisms for dispute resolution
 * and emergency overrides. Provides kill-switch functionality.
 */

import { StreamUTXO, ConditionFlag, OverrideRequest } from '../types/StreamUTXO';
import { ConditionEngine } from './ConditionEngine';

export enum OverrideReason {
  DISPUTE = 'DISPUTE',
  FRAUD = 'FRAUD',
  BREACH = 'BREACH',
  MUTUAL_AGREEMENT = 'MUTUAL_AGREEMENT',
  EMERGENCY = 'EMERGENCY'
}

export interface OverrideResult {
  success: boolean;
  newUTXO?: StreamUTXO;
  message: string;
}

export class SafetyModule {
  /**
   * Execute emergency override using P2S
   * Requires valid emergency key signature
   */
  static executeOverride(
    stream: StreamUTXO,
    request: OverrideRequest,
    emergencyPubKeyHash: Buffer
  ): OverrideResult {
    // Verify emergency key matches
    if (!stream.emergencyKey.equals(emergencyPubKeyHash)) {
      return {
        success: false,
        message: 'Invalid emergency key'
      };
    }
    
    // Verify signature (simplified - in production use proper crypto)
    if (!this.verifyEmergencySignature(request, emergencyPubKeyHash)) {
      return {
        success: false,
        message: 'Invalid emergency signature'
      };
    }
    
    // Create overridden UTXO
    const newUTXO: StreamUTXO = {
      ...stream,
      conditions: ConditionEngine.setCondition(
        ConditionEngine.clearCondition(stream.conditions, ConditionFlag.ACTIVE),
        ConditionFlag.EMERGENCY
      ),
      recipient: request.newRecipient || stream.recipient
    };
    
    return {
      success: true,
      newUTXO,
      message: `Override executed: ${request.reason}`
    };
  }
  
  /**
   * Initiate dispute mode
   * Freezes stream until resolution
   */
  static initiateDispute(stream: StreamUTXO, reason: string): StreamUTXO {
    return {
      ...stream,
      conditions: ConditionEngine.setCondition(
        ConditionEngine.clearCondition(stream.conditions, ConditionFlag.ACTIVE),
        ConditionFlag.DISPUTED
      )
    };
  }
  
  /**
   * Resolve dispute
   * Can redirect funds or resume stream
   */
  static resolveDispute(
    stream: StreamUTXO,
    resolution: 'resume' | 'redirect',
    newRecipient?: Buffer
  ): StreamUTXO {
    if (!ConditionEngine.hasCondition(stream, ConditionFlag.DISPUTED)) {
      throw new Error('Stream is not in dispute');
    }
    
    if (resolution === 'redirect' && !newRecipient) {
      throw new Error('New recipient required for redirect');
    }
    
    return {
      ...stream,
      recipient: newRecipient || stream.recipient,
      conditions: ConditionEngine.setCondition(
        ConditionEngine.clearCondition(stream.conditions, ConditionFlag.DISPUTED),
        ConditionFlag.ACTIVE
      )
    };
  }
  
  /**
   * Emergency kill switch
   * Immediately terminates stream and returns funds to sender
   */
  static killSwitch(stream: StreamUTXO): StreamUTXO {
    return {
      ...stream,
      recipient: stream.sender, // Return to sender
      conditions: ConditionEngine.setCondition(
        ConditionEngine.clearCondition(stream.conditions, ConditionFlag.ACTIVE),
        ConditionFlag.EMERGENCY | ConditionFlag.EXPIRED
      )
    };
  }
  
  /**
   * Refund remaining balance to sender
   * Used in emergency or mutual cancellation
   */
  static refundToSender(stream: StreamUTXO): StreamUTXO {
    return {
      ...stream,
      recipient: stream.sender,
      conditions: ConditionEngine.setCondition(
        stream.conditions,
        ConditionFlag.EXPIRED
      )
    };
  }
  
  /**
   * Check if override is allowed
   * Validates conditions for emergency override
   */
  static canOverride(stream: StreamUTXO): boolean {
    // Cannot override if already in emergency mode
    if (ConditionEngine.hasCondition(stream, ConditionFlag.EMERGENCY)) {
      return false;
    }
    
    // Cannot override if expired
    if (ConditionEngine.hasCondition(stream, ConditionFlag.EXPIRED)) {
      return false;
    }
    
    return true;
  }
  
  /**
   * Verify emergency signature (simplified)
   * In production, use proper ECDSA verification
   */
  private static verifyEmergencySignature(
    request: OverrideRequest,
    pubKeyHash: Buffer
  ): boolean {
    // Simplified verification - in production use libauth or similar
    // This would verify ECDSA signature against emergency key
    return request.emergencySignature.length === 64; // Placeholder
  }
  
  /**
   * Create emergency override request
   */
  static createOverrideRequest(
    streamId: Buffer,
    reason: OverrideReason,
    emergencyKey: Buffer,
    newRecipient?: Buffer
  ): OverrideRequest {
    // In production, sign with private key
    const signature = Buffer.alloc(64); // Placeholder signature
    
    return {
      streamId,
      reason,
      emergencySignature: signature,
      newRecipient
    };
  }
  
  /**
   * Log safety event
   * For audit trail and transparency
   */
  static logSafetyEvent(
    streamId: Buffer,
    eventType: string,
    details: string
  ): void {
    // In production, emit event or write to audit log
    console.log(`[SAFETY] ${eventType} on stream ${streamId.toString('hex')}: ${details}`);
  }
}
