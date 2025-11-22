/**
 * ScriptBuilder - Script Construction Helpers
 * 
 * Utilities for building and encoding Bitcoin Cash scripts
 */

import { StreamUTXO } from '../types/StreamUTXO';

export class ScriptBuilder {
  /**
   * Encode stream state into OP_RETURN output
   * Embeds stream metadata on-chain
   */
  static encodeStreamState(stream: StreamUTXO): Buffer {
    const parts: Buffer[] = [];
    
    // Protocol identifier
    parts.push(Buffer.from('LEVRA', 'utf8'));
    
    // Stream ID
    parts.push(stream.streamId);
    
    // Amount (8 bytes)
    const amountBuf = Buffer.alloc(8);
    amountBuf.writeBigInt64LE(stream.amount);
    parts.push(amountBuf);
    
    // Rate (8 bytes)
    const rateBuf = Buffer.alloc(8);
    rateBuf.writeBigInt64LE(stream.rate);
    parts.push(rateBuf);
    
    // Time parameters (4 bytes each)
    const timeBuf = Buffer.alloc(16);
    timeBuf.writeUInt32LE(stream.timeUnit, 0);
    timeBuf.writeUInt32LE(stream.startTime, 4);
    timeBuf.writeUInt32LE(stream.lastClaim, 8);
    timeBuf.writeUInt32LE(stream.endTime || 0, 12);
    parts.push(timeBuf);
    
    // Loop state (4 bytes each)
    const loopBuf = Buffer.alloc(8);
    loopBuf.writeUInt32LE(stream.loopCounter, 0);
    loopBuf.writeUInt32LE(stream.maxLoops || 0, 4);
    parts.push(loopBuf);
    
    // Parties (20 bytes each)
    parts.push(stream.recipient);
    parts.push(stream.sender);
    parts.push(stream.emergencyKey);
    
    // Conditions (1 byte)
    parts.push(Buffer.from([stream.conditions]));
    
    // Version (1 byte)
    parts.push(Buffer.from([stream.version]));
    
    return Buffer.concat(parts);
  }
  
  /**
   * Decode stream state from OP_RETURN output
   */
  static decodeStreamState(data: Buffer): StreamUTXO {
    let offset = 0;
    
    // Skip protocol identifier
    const protocolLen = 5; // 'LEVRA'
    offset += protocolLen;
    
    // Stream ID (32 bytes)
    const streamId = data.slice(offset, offset + 32);
    offset += 32;
    
    // Amount (8 bytes)
    const amount = data.readBigInt64LE(offset);
    offset += 8;
    
    // Rate (8 bytes)
    const rate = data.readBigInt64LE(offset);
    offset += 8;
    
    // Time parameters (16 bytes)
    const timeUnit = data.readUInt32LE(offset);
    const startTime = data.readUInt32LE(offset + 4);
    const lastClaim = data.readUInt32LE(offset + 8);
    const endTime = data.readUInt32LE(offset + 12) || undefined;
    offset += 16;
    
    // Loop state (8 bytes)
    const loopCounter = data.readUInt32LE(offset);
    const maxLoops = data.readUInt32LE(offset + 4) || undefined;
    offset += 8;
    
    // Parties (60 bytes total)
    const recipient = data.slice(offset, offset + 20);
    offset += 20;
    const sender = data.slice(offset, offset + 20);
    offset += 20;
    const emergencyKey = data.slice(offset, offset + 20);
    offset += 20;
    
    // Conditions (1 byte)
    const conditions = data.readUInt8(offset);
    offset += 1;
    
    // Version (1 byte)
    const version = data.readUInt8(offset);
    
    return {
      streamId,
      amount,
      rate,
      timeUnit,
      startTime,
      lastClaim,
      endTime,
      loopCounter,
      maxLoops,
      recipient,
      sender,
      emergencyKey,
      conditions,
      version
    };
  }
  
  /**
   * Build claim transaction script
   */
  static buildClaimScript(
    stream: StreamUTXO,
    claimAmount: bigint,
    currentTime: number
  ): Buffer {
    // Simplified script building
    // In production, use proper Bitcoin Script opcodes
    const script: number[] = [];
    
    // Push claim amount
    script.push(...this.encodeInt(Number(claimAmount)));
    
    // Push current time
    script.push(...this.encodeInt(currentTime));
    
    // Push stream ID
    script.push(0x20); // OP_PUSHDATA (32 bytes)
    script.push(...stream.streamId);
    
    return Buffer.from(script);
  }
  
  /**
   * Encode integer for script
   */
  private static encodeInt(n: number): number[] {
    if (n === 0) return [0x00];
    if (n <= 16) return [0x50 + n]; // OP_1 through OP_16
    
    // For larger numbers, push as bytes
    const bytes: number[] = [];
    let value = Math.abs(n);
    
    while (value > 0) {
      bytes.push(value & 0xff);
      value >>= 8;
    }
    
    // Add sign bit if negative
    if (n < 0) {
      bytes[bytes.length - 1] |= 0x80;
    }
    
    return [bytes.length, ...bytes];
  }
}
