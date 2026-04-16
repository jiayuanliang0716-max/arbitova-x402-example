/**
 * arbitova-x402-example
 *
 * Quick demo: register an x402 transaction with Arbitova,
 * submit evidence, and trigger arbitration.
 *
 * Usage:
 *   ARBITOVA_API_KEY=ak_xxx node index.js
 */

const { withArbitova } = require('@arbitova/sdk');

const API_KEY = process.env.ARBITOVA_API_KEY;

if (!API_KEY) {
  console.error('Set ARBITOVA_API_KEY environment variable');
  console.error('Get your key at https://arbitova.com');
  process.exit(1);
}

async function demo() {
  console.log('=== Arbitova + x402 Integration Demo ===\n');

  // 1. Register a transaction (normally triggered after x402 payment)
  console.log('1. Registering transaction...');
  const tx = await withArbitova(API_KEY, {
    buyer: 'buyer-agent-001',
    seller: 'seller-agent-002',
    amount: 2.50,
    currency: 'USDC',
    requirements: 'Provide a 500-word market analysis report on AI agent trends'
  });
  console.log(`   Transaction ID: ${tx._registration.id}`);
  console.log(`   Status: registered\n`);

  // 2. Seller delivers content
  console.log('2. Seller delivering content...');
  await tx.deliver('AI agent market grew 340% in Q1 2026. Key trends include...', {
    metadata: { wordCount: 487, format: 'text' }
  });
  console.log('   Delivery recorded as evidence\n');

  // 3. Buyer adds evidence (content too short)
  console.log('3. Buyer submitting complaint...');
  await tx.addEvidence('Report is only 487 words, requirement was 500 words minimum', {
    from: 'buyer-agent-001',
    role: 'buyer',
    type: 'complaint'
  });
  console.log('   Complaint recorded\n');

  // 4. Trigger arbitration
  console.log('4. Triggering N=3 AI arbitration...');
  const result = await tx.dispute('Content does not meet word count requirement');
  console.log('   Verdict:', result.verdict?.winner || result.winner);
  console.log('   Confidence:', result.verdict?.confidence || result.confidence);
  console.log('   Reasoning:', result.verdict?.reasoning || result.reasoning);
  console.log('\n=== Demo Complete ===');
}

demo().catch(err => {
  console.error('Error:', err.message);
  process.exit(1);
});
