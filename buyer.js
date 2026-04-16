/**
 * x402 Buyer Agent — purchases content and can dispute if unsatisfied
 *
 * Flow:
 *   1. Request resource → get 402 with price
 *   2. Pay via x402 protocol
 *   3. Receive content + Arbitova transaction ID
 *   4. If content doesn't meet requirements → dispute via Arbitova
 */

const { Arbitova } = require('@arbitova/sdk');

const ARBITOVA_KEY = process.env.ARBITOVA_API_KEY;
const SELLER_URL = process.env.SELLER_URL || 'http://localhost:3001';

async function buyReport(reportId) {
  console.log(`\n--- Buying: ${reportId} ---\n`);

  // Step 1: Request the resource
  const priceRes = await fetch(`${SELLER_URL}/${reportId}`);

  if (priceRes.status === 402) {
    const pricing = await priceRes.json();
    console.log(`Price: ${pricing.price} ${pricing.currency} on ${pricing.network}`);
    console.log('Paying via x402...\n');

    // Step 2: Pay (in production, this signs a real crypto transaction)
    const paymentProof = 'x402_payment_proof_' + Date.now();

    // Step 3: Request again with payment
    const contentRes = await fetch(`${SELLER_URL}/${reportId}`, {
      headers: {
        'x-402-payment': paymentProof,
        'x-buyer-agent': 'buyer-agent-demo'
      }
    });

    const data = await contentRes.json();
    console.log('Content received:', data.content.substring(0, 80) + '...');

    if (data.arbitova) {
      console.log('\nArbitova protection active:');
      console.log(`  Transaction ID: ${data.arbitova.transactionId}`);
      console.log(`  Protected: ${data.arbitova.protected}`);

      // Step 4: Verify content quality — dispute if needed
      const isContentGood = data.content.length > 20;

      if (!isContentGood) {
        console.log('\nContent too short! Filing dispute...');
        const client = new Arbitova({ apiKey: ARBITOVA_KEY });
        const verdict = await client.triggerArbitration(data.arbitova.transactionId);
        console.log('Verdict:', verdict);
      } else {
        console.log('\nContent looks good. Transaction complete.');
      }
    }

    return data;
  }

  const data = await priceRes.json();
  console.log('Received:', data);
  return data;
}

// Run demo
(async () => {
  await buyReport('market-analysis');
  await buyReport('integration-guide');
  await buyReport('nonexistent-report');
})();
