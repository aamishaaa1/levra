#!/usr/bin/env node

/**
 * Generate Contract Addresses for Chipnet Deployment
 * Uses ES modules to work with CashScript 0.12
 */

import { Contract, ElectrumNetworkProvider } from 'cashscript';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Example parameters - customize these for your deployment
const EXAMPLE_PARAMS = {
  StreamInit: {
    sender: Buffer.from('0000000000000000000000000000000000000000', 'hex'),
    recipient: Buffer.from('1111111111111111111111111111111111111111', 'hex'),
    amount: 100000000n, // 1 BCH in satoshis
    rate: 1000n,
    isActive: true,
    streamId: Buffer.from('a'.repeat(64), 'hex')
  },
  StreamWithdraw: {
    recipient: Buffer.from('1111111111111111111111111111111111111111', 'hex'),
    sender: Buffer.from('0000000000000000000000000000000000000000', 'hex'),
    rate: 1000n,
    lastClaim: Math.floor(Date.now() / 1000),
    isActive: true,
    isPaused: false,
    streamId: Buffer.from('a'.repeat(64), 'hex')
  },
  StreamRenew: {
    recipient: Buffer.from('1111111111111111111111111111111111111111', 'hex'),
    sender: Buffer.from('0000000000000000000000000000000000000000', 'hex'),
    rate: 1000n,
    loopCounter: 0,
    remainingAmount: 100000000n,
    isActive: true,
    isPaused: false,
    streamId: Buffer.from('a'.repeat(64), 'hex')
  },
  EmergencyOverride: {
    recipient: Buffer.from('1111111111111111111111111111111111111111', 'hex'),
    sender: Buffer.from('0000000000000000000000000000000000000000', 'hex'),
    emergencyKey: Buffer.from('2222222222222222222222222222222222222222', 'hex'),
    remainingAmount: 100000000n,
    isEmergency: false,
    streamId: Buffer.from('a'.repeat(64), 'hex')
  }
};

console.log('╔════════════════════════════════════════════════════════╗');
console.log('║  Levra Contract Address Generation                     ║');
console.log('╚════════════════════════════════════════════════════════╝\n');

const provider = new ElectrumNetworkProvider('chipnet');
const results = [];

for (const [contractName, params] of Object.entries(EXAMPLE_PARAMS)) {
  try {
    console.log(`\n📍 Generating address for ${contractName}...`);
    
    const artifactPath = path.join(__dirname, `${contractName}.json`);
    const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
    
    const contract = new Contract(artifact, Object.values(params), { provider });
    const address = contract.address;
    
    console.log(`✓ Address: ${address}`);
    
    results.push({
      name: contractName,
      address: address,
      parameters: Object.keys(params)
    });
    
  } catch (error) {
    console.error(`❌ Failed to generate address for ${contractName}:`, error.message);
  }
}

// Save addresses
const output = {
  network: 'chipnet',
  timestamp: new Date().toISOString(),
  contracts: results
};

const outputPath = path.join(__dirname, '..', 'contract-addresses.json');
fs.writeFileSync(outputPath, JSON.stringify(output, null, 2));

console.log('\n╔════════════════════════════════════════════════════════╗');
console.log('║  ✓ Address Generation Complete!                        ║');
console.log('╚════════════════════════════════════════════════════════╝\n');

console.log('Contract Addresses:\n');
for (const result of results) {
  console.log(`${result.name}:`);
  console.log(`  ${result.address}\n`);
}

console.log(`💾 Addresses saved to: contract-addresses.json\n`);
console.log('Next Steps:');
console.log('  1. Get testnet BCH: https://tbch.googol.cash/');
console.log('  2. Send BCH to contract addresses to fund them');
console.log('  3. Test contract interactions');
console.log('  4. Update frontend with these addresses\n');
