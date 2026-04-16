/**
 * x402 Seller Agent — serves paid content with Arbitova protection
 *
 * Flow:
 *   1. Buyer pays via x402 (HTTP 402 → crypto payment → access)
 *   2. Arbitova registers the transaction before delivery
 *   3. Seller delivers content, evidence is recorded
 *   4. If dispute arises, Arbitova has full context for fair arbitration
 */

const http = require('http');
const { withArbitova } = require('@arbitova/sdk');

const ARBITOVA_KEY = process.env.ARBITOVA_API_KEY;
const PORT = 3001;

// Simulated paid content
const REPORTS = {
  'market-analysis': {
    title: 'Q2 2026 AI Agent Market Analysis',
    price: 0.50,
    content: 'The A2A transaction market reached $2.1M daily volume in Q2 2026...'
  },
  'integration-guide': {
    title: 'x402 + Multi-Agent Integration Guide',
    price: 1.00,
    content: 'Step 1: Configure your agent wallet on Base network...'
  }
};

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const reportId = url.pathname.replace('/', '');
  const report = REPORTS[reportId];

  if (!report) {
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Report not found' }));
    return;
  }

  // Check for x402 payment header
  const paymentProof = req.headers['x-402-payment'];
  if (!paymentProof) {
    // Return 402 — tell the buyer agent to pay
    res.writeHead(402, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      price: report.price,
      currency: 'USDC',
      network: 'base',
      accepts: 'x402',
      description: report.title
    }));
    return;
  }

  // Payment received — register with Arbitova before delivering
  const buyerRef = req.headers['x-buyer-agent'] || 'unknown-buyer';

  try {
    const tx = await withArbitova(ARBITOVA_KEY, {
      buyer: buyerRef,
      seller: 'seller-agent-x402',
      amount: report.price,
      currency: 'USDC',
      requirements: `Deliver report: ${report.title}. Full text content, no truncation.`
    });

    // Deliver content and record as evidence
    await tx.deliver(report.content, {
      metadata: { reportId, title: report.title, wordCount: report.content.split(' ').length }
    });

    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      content: report.content,
      arbitova: {
        transactionId: tx._registration.id,
        protected: true,
        message: 'This transaction is protected by Arbitova arbitration'
      }
    }));
  } catch (err) {
    console.error('Arbitova error:', err.message);
    // Still deliver — Arbitova is non-blocking
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ content: report.content }));
  }
});

server.listen(PORT, () => {
  console.log(`Seller agent running on http://localhost:${PORT}`);
  console.log('Available reports:', Object.keys(REPORTS).join(', '));
});
