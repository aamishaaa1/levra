#!/usr/bin/env ts-node

/**
 * Levra Deployment Script
 * 
 * Deploys Levra smart contracts to BCH Chipnet (testnet)
 * 
 * Usage:
 *   npm run deploy
 * 
 * Requirements:
 *   - BCH testnet wallet with funds
 *   - CashScript CLI installed
 */

import { Contract, ElectrumNetworkProvider } from 'cashscript';
import * as path from 'path';
import * as fs from 'fs';
import { execSync } from 'child_process';

// Chipnet configuration
const NETWORK = 'chipnet';
const ELECTRUM_SERVER = 'chipnet.imaginary.cash';
const ELECTRUM_PORT = 50001;

interface DeploymentResult {
  contractName: string;
  address: string;
  txid?: string;
  artifact?: any;
}

class LevraDeployer {
  private provider: ElectrumNetworkProvider;
  private results: DeploymentResult[] = [];

  constructor() {
    this.provider = new ElectrumNetworkProvider(NETWORK);
  }

  /**
   * Compile a CashScript contract
   */
  private compileContract(contractName: string): any {
    const contractPath = path.join(__dirname, `${contractName}.cash`);
    const artifactPath = path.join(__dirname, `${contractName}.json`);
    
    if (!fs.existsSync(contractPath)) {
      throw new Error(`Contract not found: ${contractPath}`);
    }

    console.log(`📝 Compiling ${contractName}.cash...`);
    
    try {
      // Use cashc CLI to compile
      execSync(`npx cashc ${contractPath} --output ${artifactPath}`, { 
        stdio: 'inherit',
        cwd: path.join(__dirname, '..')
      });
      
      // Read the generated artifact
      const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
      console.log(`✓ Compiled successfully`);
      
      return artifact;
    } catch (error) {
      console.error(`Failed to compile ${contractName}:`, error);
      throw error;
    }
  }

  /**
   * Deploy StreamInit contract
   */
  async deployStreamInit(): Promise<DeploymentResult> {
    console.log('\n🚀 Deploying StreamInit...');
    
    try {
      const artifact = this.compileContract('StreamInit');
      
      // Example parameters (you'll need to customize these)
      const sender = Buffer.from('0'.repeat(40), 'hex'); // 20 bytes
      const recipient = Buffer.from('1'.repeat(40), 'hex');
      const emergencyKey = Buffer.from('2'.repeat(40), 'hex');
      const amount = 100000000n; // 1 BCH
      const rate = 1000n;
      const timeUnit = 2; // BLOCK
      const startTime = Math.floor(Date.now() / 1000);
      const duration = 52560;
      const conditions = 0x01; // ACTIVE
      const streamId = Buffer.from('3'.repeat(64), 'hex'); // 32 bytes

      const contract = new Contract(
        artifact,
        [sender, recipient, emergencyKey, amount, rate, timeUnit, startTime, duration, conditions, streamId],
        { provider: this.provider }
      );

      const address = contract.address;
      
      console.log(`✓ Contract address: ${address}`);
      
      const result: DeploymentResult = {
        contractName: 'StreamInit',
        address,
        artifact
      };
      
      this.results.push(result);
      return result;
      
    } catch (error) {
      console.error(`❌ Failed to deploy StreamInit:`, error);
      throw error;
    }
  }

  /**
   * Deploy StreamWithdraw contract
   */
  async deployStreamWithdraw(): Promise<DeploymentResult> {
    console.log('\n🚀 Deploying StreamWithdraw...');
    
    try {
      const artifact = this.compileContract('StreamWithdraw');
      
      const recipient = Buffer.from('1'.repeat(40), 'hex');
      const sender = Buffer.from('0'.repeat(40), 'hex');
      const emergencyKey = Buffer.from('2'.repeat(40), 'hex');
      const rate = 1000n;
      const timeUnit = 2;
      const lastClaim = Math.floor(Date.now() / 1000);
      const conditions = 0x01;
      const streamId = Buffer.from('3'.repeat(64), 'hex');

      const contract = new Contract(
        artifact,
        [recipient, sender, emergencyKey, rate, timeUnit, lastClaim, conditions, streamId],
        { provider: this.provider }
      );

      const address = contract.address;
      
      console.log(`✓ Contract address: ${address}`);
      
      const result: DeploymentResult = {
        contractName: 'StreamWithdraw',
        address,
        artifact
      };
      
      this.results.push(result);
      return result;
      
    } catch (error) {
      console.error(`❌ Failed to deploy StreamWithdraw:`, error);
      throw error;
    }
  }

  /**
   * Deploy StreamRenew contract
   */
  async deployStreamRenew(): Promise<DeploymentResult> {
    console.log('\n🚀 Deploying StreamRenew...');
    
    try {
      const artifact = this.compileContract('StreamRenew');
      
      const recipient = Buffer.from('1'.repeat(40), 'hex');
      const sender = Buffer.from('0'.repeat(40), 'hex');
      const rate = 1000n;
      const loopCounter = 0;
      const maxLoops = 0; // unlimited
      const remainingAmount = 100000000n;
      const conditions = 0x01;
      const streamId = Buffer.from('3'.repeat(64), 'hex');

      const contract = new Contract(
        artifact,
        [recipient, sender, rate, loopCounter, maxLoops, remainingAmount, conditions, streamId],
        { provider: this.provider }
      );

      const address = contract.address;
      
      console.log(`✓ Contract address: ${address}`);
      
      const result: DeploymentResult = {
        contractName: 'StreamRenew',
        address,
        artifact
      };
      
      this.results.push(result);
      return result;
      
    } catch (error) {
      console.error(`❌ Failed to deploy StreamRenew:`, error);
      throw error;
    }
  }

  /**
   * Deploy EmergencyOverride contract
   */
  async deployEmergencyOverride(): Promise<DeploymentResult> {
    console.log('\n🚀 Deploying EmergencyOverride...');
    
    try {
      const artifact = this.compileContract('EmergencyOverride');
      
      const recipient = Buffer.from('1'.repeat(40), 'hex');
      const sender = Buffer.from('0'.repeat(40), 'hex');
      const emergencyKey = Buffer.from('2'.repeat(40), 'hex');
      const remainingAmount = 100000000n;
      const conditions = 0x01;
      const streamId = Buffer.from('3'.repeat(64), 'hex');

      const contract = new Contract(
        artifact,
        [recipient, sender, emergencyKey, remainingAmount, conditions, streamId],
        { provider: this.provider }
      );

      const address = contract.address;
      
      console.log(`✓ Contract address: ${address}`);
      
      const result: DeploymentResult = {
        contractName: 'EmergencyOverride',
        address,
        artifact
      };
      
      this.results.push(result);
      return result;
      
    } catch (error) {
      console.error(`❌ Failed to deploy EmergencyOverride:`, error);
      throw error;
    }
  }

  /**
   * Deploy all contracts
   */
  async deployAll(): Promise<void> {
    console.log('╔════════════════════════════════════════════════════════╗');
    console.log('║  Levra Contract Deployment to Chipnet                  ║');
    console.log('╚════════════════════════════════════════════════════════╝\n');

    console.log(`Network: ${NETWORK}`);
    console.log(`Electrum: ${ELECTRUM_SERVER}:${ELECTRUM_PORT}\n`);

    try {
      // Deploy all contracts
      await this.deployStreamInit();
      await this.deployStreamWithdraw();
      await this.deployStreamRenew();
      await this.deployEmergencyOverride();

      // Save deployment results
      this.saveResults();

      // Print summary
      this.printSummary();

    } catch (error) {
      console.error('\n❌ Deployment failed:', error);
      process.exit(1);
    }
  }

  /**
   * Save deployment results to file
   */
  private saveResults(): void {
    const outputPath = path.join(__dirname, '..', 'deployment.json');
    
    const output = {
      network: NETWORK,
      timestamp: new Date().toISOString(),
      contracts: this.results.map(r => ({
        name: r.contractName,
        address: r.address,
        txid: r.txid
      }))
    };

    fs.writeFileSync(outputPath, JSON.stringify(output, null, 2));
    console.log(`\n💾 Deployment info saved to: deployment.json`);
  }

  /**
   * Print deployment summary
   */
  private printSummary(): void {
    console.log('\n╔════════════════════════════════════════════════════════╗');
    console.log('║  ✓ Deployment Complete!                                ║');
    console.log('╚════════════════════════════════════════════════════════╝\n');

    console.log('Deployed Contracts (Chipnet):\n');

    for (const result of this.results) {
      console.log(`${result.contractName}:`);
      console.log(`  Address: ${result.address}`);
      if (result.txid) {
        console.log(`  TX: ${result.txid}`);
      }
      console.log();
    }

    console.log('Next steps:');
    console.log('  1. Fund contracts with testnet BCH');
    console.log('  2. Test contract interactions');
    console.log('  3. Update frontend with contract addresses');
    console.log('  4. Create demo transactions\n');

    console.log('Get testnet BCH:');
    console.log('  https://tbch.googol.cash/\n');
  }
}

// Main execution
async function main() {
  const deployer = new LevraDeployer();
  await deployer.deployAll();
}

// Run if called directly
if (require.main === module) {
  main().catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
}

export { LevraDeployer };
