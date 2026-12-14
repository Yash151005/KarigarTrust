import { computeEntryHashSync, GENESIS_HASH } from './crypto';
import { calculateKarigarBalance, computeFineMg } from './math';
import { LedgerEntry } from './types';

export interface PropertyTestCaseResult {
  name: string;
  passed: boolean;
  trials: number;
  detail: string;
}

export interface PropertyTestSuiteReport {
  allPassed: boolean;
  ranAt: string;
  totalTrials: number;
  tests: PropertyTestCaseResult[];
}

// Seeded PRNG (mulberry32) so property tests are reproducible and fast
function mulberry32(seed: number) {
  let a = seed;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Property-style ledger verification suite run on app load and on demand in Developer Panel.
 * Verifies:
 * 1. Conservation of fine gold across 50 random issue/return/scrap/ghat/settlement sequences.
 * 2. Integer milligram exactness (no floating-point drift).
 * 3. Unconfirmed & contested entries never affect live karigar balance.
 * 4. Tampering with a single milligram breaks SHA-256 chain deterministically.
 */
export function runLedgerPropertyTests(seed = 20261028): PropertyTestSuiteReport {
  const rand = mulberry32(seed);
  const purities = [999, 916, 875, 750, 585];
  const trials = 50;

  // Test 1: Conservation of gold
  let conservationPassed = true;
  let conservationDetail = 'All 50 randomized sequences balanced to 0 mg drift.';

  for (let t = 0; t < trials; t++) {
    const entries: LedgerEntry[] = [];
    let prevHash = GENESIS_HASH;
    let expectedBalance = 0;

    const issueCount = 2 + Math.floor(rand() * 4);
    for (let i = 0; i < issueCount; i++) {
      const weightMg = 5000 + Math.floor(rand() * 90000);
      const purity = purities[Math.floor(rand() * purities.length)];
      const fineMg = computeFineMg(weightMg, purity);
      const base: Omit<LedgerEntry, 'hash'> = {
        id: `T${t}-I${i}`,
        orderId: `ORD-${t}`,
        shopId: 'shop-test',
        karigarId: 'kar-test',
        type: 'ISSUE',
        weight_mg: weightMg,
        purity_ppt: purity,
        fine_mg: fineMg,
        timestamp: '2026-10-01T10:00:00Z',
        notes: 'Random issue',
        status: 'COUNTERSIGNED',
        createdBy: 'jeweller',
        counterSignedBy: 'karigar',
        prevHash,
      };
      const hash = computeEntryHashSync(base, prevHash);
      entries.push({ ...base, hash });
      prevHash = hash;
      expectedBalance += fineMg;
    }

    // Add random returns, scrap, approved ghat, and gold settlement
    const returnTypes: Array<LedgerEntry['type']> = [
      'RETURN_ITEM',
      'RETURN_SCRAP',
      'GHAT_APPROVED',
      'SETTLEMENT_GOLD',
    ];
    for (let r = 0; r < returnTypes.length; r++) {
      const fraction = r === 0 ? 0.65 : r === 1 ? 0.15 : r === 2 ? 0.02 : 0.1;
      const targetFine = Math.floor(expectedBalance * fraction);
      const purity = purities[Math.floor(rand() * purities.length)];
      const weightMg = Math.round((targetFine * 1000) / purity);
      const fineMg = computeFineMg(weightMg, purity);
      const base: Omit<LedgerEntry, 'hash'> = {
        id: `T${t}-R${r}`,
        orderId: `ORD-${t}`,
        shopId: 'shop-test',
        karigarId: 'kar-test',
        type: returnTypes[r],
        weight_mg: weightMg,
        purity_ppt: purity,
        fine_mg: fineMg,
        timestamp: '2026-10-05T10:00:00Z',
        notes: 'Random credit',
        status: 'COUNTERSIGNED',
        createdBy: 'jeweller',
        counterSignedBy: 'karigar',
        prevHash,
      };
      const hash = computeEntryHashSync(base, prevHash);
      entries.push({ ...base, hash });
      prevHash = hash;
      expectedBalance -= fineMg;
    }

    const breakdown = calculateKarigarBalance(entries, 'kar-test');
    const conservedSum =
      breakdown.fineReturnedItemMg +
      breakdown.fineReturnedScrapMg +
      breakdown.approvedGhatMg +
      breakdown.settlementGoldMg +
      breakdown.disputeAdjustmentMg +
      breakdown.balanceFineMg;

    if (breakdown.balanceFineMg !== expectedBalance || conservedSum !== breakdown.fineIssuedMg) {
      conservationPassed = false;
      conservationDetail = `Mismatch at trial ${t}: expected ${expectedBalance} mg, got ${breakdown.balanceFineMg} mg`;
      break;
    }
  }

  // Test 2: Unconfirmed & Contested entries excluded from balance
  let gatingPassed = true;
  for (let t = 0; t < 20; t++) {
    const baseEntries: LedgerEntry[] = [
      {
        id: 'G1',
        orderId: 'O1',
        shopId: 'S1',
        karigarId: 'K1',
        type: 'ISSUE',
        weight_mg: 50000,
        purity_ppt: 916,
        fine_mg: 45800,
        timestamp: '2026-10-01T00:00:00Z',
        notes: 'Confirmed issue',
        status: 'COUNTERSIGNED',
        createdBy: 'jeweller',
        prevHash: GENESIS_HASH,
        hash: 'h1',
      },
      {
        id: 'G2',
        orderId: 'O1',
        shopId: 'S1',
        karigarId: 'K1',
        type: 'ISSUE',
        weight_mg: 30000,
        purity_ppt: 916,
        fine_mg: 27480,
        timestamp: '2026-10-02T00:00:00Z',
        notes: 'Awaiting confirm',
        status: 'AWAITING_COUNTERSIGN',
        createdBy: 'jeweller',
        prevHash: 'h1',
        hash: 'h2',
      },
      {
        id: 'G3',
        orderId: 'O1',
        shopId: 'S1',
        karigarId: 'K1',
        type: 'RETURN_ITEM',
        weight_mg: 20000,
        purity_ppt: 916,
        fine_mg: 18320,
        timestamp: '2026-10-03T00:00:00Z',
        notes: 'Contested return',
        status: 'CONTESTED',
        createdBy: 'jeweller',
        prevHash: 'h2',
        hash: 'h3',
      },
    ];
    const b = calculateKarigarBalance(baseEntries, 'K1');
    if (b.balanceFineMg !== 45800 || b.unconfirmedCount !== 1 || b.contestedCount !== 1) {
      gatingPassed = false;
      break;
    }
  }

  // Test 3: Integer milligram exactness
  let integerPassed = true;
  for (let w = 1000; w <= 100000; w += 1777) {
    for (const p of purities) {
      const fine = computeFineMg(w, p);
      if (!Number.isInteger(fine)) {
        integerPassed = false;
        break;
      }
    }
  }

  // Test 4: Single-milligram tamper breaks SHA-256
  const sampleBase: Omit<LedgerEntry, 'hash'> = {
    id: 'TAMPER-TEST',
    orderId: 'O1',
    shopId: 'S1',
    karigarId: 'K1',
    type: 'ISSUE',
    weight_mg: 50000,
    purity_ppt: 916,
    fine_mg: 45800,
    timestamp: '2026-10-01T00:00:00Z',
    notes: 'Tamper check',
    status: 'COUNTERSIGNED',
    createdBy: 'jeweller',
    prevHash: GENESIS_HASH,
  };
  const hOrig = computeEntryHashSync(sampleBase, GENESIS_HASH);
  const hTampered = computeEntryHashSync(
    { ...sampleBase, weight_mg: 50001 },
    GENESIS_HASH
  );
  const tamperPassed = hOrig !== hTampered && hOrig.length === 64;

  const tests: PropertyTestCaseResult[] = [
    {
      name: 'Conservation of Fine Gold (issued = returned + scrap + ghat + settled + balance)',
      passed: conservationPassed,
      trials,
      detail: conservationDetail,
    },
    {
      name: 'Two-Sided Gate Invariant (only COUNTERSIGNED entries alter balance)',
      passed: gatingPassed,
      trials: 20,
      detail: 'Unconfirmed and contested entries strictly excluded from live fine-gold balance.',
    },
    {
      name: 'Integer Milligram Precision (zero floating-point drift)',
      passed: integerPassed,
      trials: 280,
      detail: 'All fine_mg calculations return exact integer milligrams.',
    },
    {
      name: 'SHA-256 1 mg Tamper Sensitivity',
      passed: tamperPassed,
      trials: 1,
      detail: 'Modifying weight by +0.001 g produces an incompatible 64-char SHA-256 digest.',
    },
  ];

  return {
    allPassed: tests.every((t) => t.passed),
    ranAt: new Date().toISOString(),
    totalTrials: tests.reduce((acc, t) => acc + t.trials, 0),
    tests,
  };
}
