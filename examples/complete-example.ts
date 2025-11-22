/**
 * Complete Levra Example
 * 
 * Demonstrates all major features of the Levra protocol
 */

import {
  StreamController,
  RateEngine,
  ConditionEngine,
  SafetyModule,
  TimeUnit,
  ConditionFlag,
  UTXOManager
} from '../index';

// Example 1: Streaming Payroll
function examplePayroll() {
  console.log('\n=== Example 1: Streaming Payroll ===\n');
  
  // Create a payroll stream: 1000 BCH over 1 year
  const payroll = StreamController.createStream({
    recipient: 'employee_bch_address',
    amount: 100000000000n, // 1000 BCH
    rate: 1902587n, // ~0.019 BCH per block
    timeUnit: TimeUnit.BLOCK,
    duration: 52560 // ~1 year in blocks
  });
  
  console.log('Payroll stream created:');
  console.log(`- Amount: ${payroll.amount} satoshis`);
  console.log(`- Rate: ${payroll.rate} sats per block`);
  console.log(`- Duration: ${payroll.endTime! - payroll.startTime} seconds`);
  
  // Simulate 100 blocks passing
  const currentTime = payroll.startTime + 60000; // 100 blocks
  
  // Employee claims salary
  const claim = StreamController.claim(payroll, currentTime);
  
  console.log(`\nEmployee claimed: ${claim.claimedAmount} satoshis`);
  console.log(`Remaining balance: ${claim.newUTXO.amount} satoshis`);
  console.log(`Loop iteration: ${claim.newUTXO.loopCounter}`);
}

// Example 2: Pay-per-Use Subscription
function exampleSubscription() {
  console.log('\n=== Example 2: Pay-per-Use Subscription ===\n');
  
  // Create subscription: Pay only while service is active
  let subscription = StreamController.createStream({
    recipient: 'service_provider_address',
    amount: 10000000000n, // 100 BCH
    rate: 16666n, // ~0.00016666 BCH per minute
    timeUnit: TimeUnit.MINUTE,
    conditions: ConditionFlag.ACTIVE | ConditionFlag.SERVICE_ON
  });
  
  console.log('Subscription created with SERVICE_ON condition');
  console.log(`Service active: ${ConditionEngine.isServiceActive(subscription)}`);
  
  // Service is active - claim payment
  let currentTime = subscription.startTime + 3600; // 1 hour
  let result = StreamController.claim(subscription, currentTime);
  
  console.log(`\nClaimed after 1 hour: ${result.claimedAmount} satoshis`);
  
  subscription = result.newUTXO;
  
  // Turn off service
  subscription = StreamController.toggleService(subscription, false);
  console.log(`\nService turned off`);
  console.log(`Service active: ${ConditionEngine.isServiceActive(subscription)}`);
  
  // Turn service back on
  subscription = StreamController.toggleService(subscription, true);
  console.log(`\nService turned back on`);
  console.log(`Service active: ${ConditionEngine.isServiceActive(subscription)}`);
}

// Example 3: Milestone-Based Escrow
function exampleEscrow() {
  console.log('\n=== Example 3: Milestone-Based Escrow ===\n');
  
  // Create escrow for project with milestones
  let escrow = StreamController.createStream({
    recipient: 'contractor_address',
    amount: 50000000000n, // 500 BCH
    rate: 10000000000n, // 100 BCH per milestone
    timeUnit: TimeUnit.BLOCK,
    conditions: ConditionFlag.ACTIVE
  });
  
  console.log('Escrow created for 500 BCH project');
  console.log(`Milestone 1 reached: ${ConditionEngine.isMilestoneReached(escrow, 1)}`);
  console.log(`Milestone 2 reached: ${ConditionEngine.isMilestoneReached(escrow, 2)}`);
  
  // Complete milestone 1
  escrow = StreamController.completeMilestone(escrow, 1);
  console.log(`\nMilestone 1 completed!`);
  
  // Claim milestone 1 payment
  const claim1 = StreamController.claim(escrow, escrow.startTime + 1);
  console.log(`Claimed: ${claim1.claimedAmount} satoshis`);
  
  escrow = claim1.newUTXO;
  
  // Complete milestone 2
  escrow = StreamController.completeMilestone(escrow, 2);
  console.log(`\nMilestone 2 completed!`);
  
  // Claim milestone 2 payment
  const claim2 = StreamController.claim(escrow, escrow.lastClaim + 1);
  console.log(`Claimed: ${claim2.claimedAmount} satoshis`);
  console.log(`Remaining: ${claim2.newUTXO.amount} satoshis`);
}

// Example 4: DAO Drip Funding
function exampleDAODrip() {
  console.log('\n=== Example 4: DAO Drip Funding ===\n');
  
  // Create DAO funding stream with daily rate limit
  let daoStream = StreamController.createStream({
    recipient: 'dao_treasury_address',
    amount: 1000000000000n, // 10,000 BCH
    rate: 100000000n, // 1 BCH per day
    timeUnit: TimeUnit.DAY,
    duration: 86400 * 365 // 1 year
  });
  
  console.log('DAO drip stream created');
  console.log(`Total funding: ${daoStream.amount} satoshis`);
  console.log(`Daily rate: ${daoStream.rate} satoshis`);
  
  // Calculate claimable after 7 days
  const sevenDaysLater = daoStream.startTime + (86400 * 7);
  const claimable = RateEngine.calculateClaimable(daoStream, sevenDaysLater);
  
  console.log(`\nClaimable after 7 days: ${claimable} satoshis (7 BCH)`);
  
  // Estimate depletion
  const depletionTime = RateEngine.estimateDepletion(daoStream);
  const daysUntilDepletion = (depletionTime - daoStream.startTime) / 86400;
  
  console.log(`Stream will deplete in ${daysUntilDepletion} days`);
}

// Example 5: Emergency Override (P2S)
function exampleEmergencyOverride() {
  console.log('\n=== Example 5: Emergency Override (P2S) ===\n');
  
  // Create stream with emergency key
  let stream = StreamController.createStream({
    recipient: 'recipient_address',
    amount: 10000000000n, // 100 BCH
    rate: 100000000n,
    timeUnit: TimeUnit.DAY,
    emergencyKey: 'emergency_key_address'
  });
  
  console.log('Stream created with emergency key');
  console.log(`Can override: ${SafetyModule.canOverride(stream)}`);
  
  // Initiate dispute
  stream = StreamController.dispute(stream, 'Payment disagreement');
  console.log(`\nDispute initiated`);
  console.log(`Stream disputed: ${ConditionEngine.hasCondition(stream, ConditionFlag.DISPUTED)}`);
  console.log(`Can claim: ${ConditionEngine.canClaim(stream)}`);
  
  // Resolve dispute
  stream = SafetyModule.resolveDispute(stream, 'resume');
  console.log(`\nDispute resolved - stream resumed`);
  console.log(`Stream disputed: ${ConditionEngine.hasCondition(stream, ConditionFlag.DISPUTED)}`);
  console.log(`Can claim: ${ConditionEngine.canClaim(stream)}`);
  
  // Execute kill switch
  const originalRecipient = stream.recipient;
  stream = SafetyModule.killSwitch(stream);
  console.log(`\nKill switch activated`);
  console.log(`Funds returned to sender: ${stream.recipient.equals(stream.sender)}`);
  console.log(`Emergency mode: ${ConditionEngine.isEmergency(stream)}`);
}

// Example 6: Complete Workflow with UTXO Management
function exampleCompleteWorkflow() {
  console.log('\n=== Example 6: Complete Workflow ===\n');
  
  const utxoManager = new UTXOManager();
  
  // Create multiple streams
  const payroll = StreamController.createStream({
    recipient: 'employee1',
    amount: 100000000000n,
    rate: 1902587n,
    timeUnit: TimeUnit.BLOCK
  });
  
  const subscription = StreamController.createStream({
    recipient: 'service1',
    amount: 10000000000n,
    rate: 16666n,
    timeUnit: TimeUnit.MINUTE,
    conditions: ConditionFlag.ACTIVE | ConditionFlag.SERVICE_ON
  });
  
  // Create UTXOs
  const utxo1 = utxoManager.createStreamUTXO(payroll, 'tx1', 0);
  const utxo2 = utxoManager.createStreamUTXO(subscription, 'tx2', 0);
  
  console.log(`Created ${utxoManager.getUTXOCount()} stream UTXOs`);
  console.log(`Active streams: ${utxoManager.getActiveStreams().length}`);
  
  // Get stream by ID
  const foundStream = utxoManager.getStreamById(payroll.streamId);
  console.log(`\nFound stream: ${foundStream !== undefined}`);
  
  // Claim from payroll
  const currentTime = payroll.startTime + 60000;
  const claim = StreamController.claim(payroll, currentTime);
  
  // Update UTXO with new state
  utxoManager.updateStreamState('tx1', 0, claim.newUTXO);
  
  console.log(`\nClaimed ${claim.claimedAmount} satoshis`);
  console.log(`Loop iteration: ${claim.newUTXO.loopCounter}`);
  
  // Get updated state
  const state = StreamController.getState(claim.newUTXO, currentTime);
  console.log(`\nStream state:`);
  console.log(`- Active: ${state.isActive}`);
  console.log(`- Remaining: ${state.remainingBalance} satoshis`);
  console.log(`- Claimable: ${state.claimableAmount} satoshis`);
  console.log(`- Iteration: ${state.loopIteration}`);
}

// Run all examples
function runAllExamples() {
  console.log('╔════════════════════════════════════════════════════════╗');
  console.log('║  Levra - Programmable Money Streams on Bitcoin Cash   ║');
  console.log('║  Complete Examples Demonstrating Layla CHIPs          ║');
  console.log('╚════════════════════════════════════════════════════════╝');
  
  examplePayroll();
  exampleSubscription();
  exampleEscrow();
  exampleDAODrip();
  exampleEmergencyOverride();
  exampleCompleteWorkflow();
  
  console.log('\n╔════════════════════════════════════════════════════════╗');
  console.log('║  All examples completed successfully!                  ║');
  console.log('╚════════════════════════════════════════════════════════╝\n');
}

// Export for use in other modules
export {
  examplePayroll,
  exampleSubscription,
  exampleEscrow,
  exampleDAODrip,
  exampleEmergencyOverride,
  exampleCompleteWorkflow,
  runAllExamples
};

// Run if executed directly
if (require.main === module) {
  runAllExamples();
}
