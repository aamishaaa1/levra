/**
 * UTXOManager - UTXO Management Utilities
 * 
 * Handles UTXO creation, tracking, and state transitions
 */

import { StreamUTXO } from '../types/StreamUTXO';
import { ScriptBuilder } from './scriptBuilder';

export interface UTXO {
  txid: string;
  vout: number;
  amount: bigint;
  script: Buffer;
  streamState?: StreamUTXO;
}

export class UTXOManager {
  private utxos: Map<string, UTXO> = new Map();
  
  /**
   * Create a new stream UTXO
   */
  createStreamUTXO(stream: StreamUTXO, txid: string, vout: number): UTXO {
    const script = ScriptBuilder.encodeStreamState(stream);
    
    const utxo: UTXO = {
      txid,
      vout,
      amount: stream.amount,
      script,
      streamState: stream
    };
    
    const key = `${txid}:${vout}`;
    this.utxos.set(key, utxo);
    
    return utxo;
  }
  
  /**
   * Get UTXO by transaction ID and output index
   */
  getUTXO(txid: string, vout: number): UTXO | undefined {
    const key = `${txid}:${vout}`;
    return this.utxos.get(key);
  }
  
  /**
   * Spend UTXO (mark as spent)
   */
  spendUTXO(txid: string, vout: number): boolean {
    const key = `${txid}:${vout}`;
    return this.utxos.delete(key);
  }
  
  /**
   * Get all UTXOs for a recipient
   */
  getUTXOsForRecipient(recipientHash: Buffer): UTXO[] {
    const result: UTXO[] = [];
    
    for (const utxo of this.utxos.values()) {
      if (utxo.streamState && utxo.streamState.recipient.equals(recipientHash)) {
        result.push(utxo);
      }
    }
    
    return result;
  }
  
  /**
   * Get all active stream UTXOs
   */
  getActiveStreams(): UTXO[] {
    const result: UTXO[] = [];
    
    for (const utxo of this.utxos.values()) {
      if (utxo.streamState && (utxo.streamState.conditions & 0x01) !== 0) {
        result.push(utxo);
      }
    }
    
    return result;
  }
  
  /**
   * Calculate total balance for recipient
   */
  getTotalBalance(recipientHash: Buffer): bigint {
    let total = 0n;
    
    for (const utxo of this.utxos.values()) {
      if (utxo.streamState && utxo.streamState.recipient.equals(recipientHash)) {
        total += utxo.streamState.amount;
      }
    }
    
    return total;
  }
  
  /**
   * Get stream by ID
   */
  getStreamById(streamId: Buffer): UTXO | undefined {
    for (const utxo of this.utxos.values()) {
      if (utxo.streamState && utxo.streamState.streamId.equals(streamId)) {
        return utxo;
      }
    }
    return undefined;
  }
  
  /**
   * Update stream state (after claim/renewal)
   */
  updateStreamState(txid: string, vout: number, newStream: StreamUTXO): boolean {
    const key = `${txid}:${vout}`;
    const utxo = this.utxos.get(key);
    
    if (!utxo) {
      return false;
    }
    
    utxo.streamState = newStream;
    utxo.amount = newStream.amount;
    utxo.script = ScriptBuilder.encodeStreamState(newStream);
    
    return true;
  }
  
  /**
   * Get UTXO count
   */
  getUTXOCount(): number {
    return this.utxos.size;
  }
  
  /**
   * Clear all UTXOs (for testing)
   */
  clear(): void {
    this.utxos.clear();
  }
}
