import { computeStatementHashSync, sha256Sync } from './crypto';
import { LedgerEntry, Order, UserRole } from './types';

/**
 * STRICT INTEGER-MILLIGRAM PARSER (Zero floating-point multiplication!).
 * Parses a decimal string with at most 3 fractional digits directly into integer mg.
 * Example: "50.125" -> 50125 mg (exact). Rejects >3 decimals, scientific notation, negatives, or >100 kg.
 */
export function parseStrictGramsToIntMg(
  raw: string,
  options: { allowZero?: boolean; maxGrams?: number } = {}
): { ok: true; mg: number } | { ok: false; error: string } {
  const { allowZero = false, maxGrams = 100000 } = options;
  const trimmed = raw.trim();
  if (!trimmed) {
    return allowZero
      ? { ok: true, mg: 0 }
      : { ok: false, error: 'Weight is required.' };
  }
  if (!/^\d+(\.\d{1,3})?$/.test(trimmed)) {
    return {
      ok: false,
      error:
        'Enter a valid positive weight with up to 3 decimal places (0.001 g precision — no floating-point drift allowed).',
    };
  }
  const [wholePart, fracPart = ''] = trimmed.split('.');
  const paddedFrac = fracPart.padEnd(3, '0');
  const mg = Number(wholePart) * 1000 + Number(paddedFrac);

  if (!Number.isSafeInteger(mg)) {
    return { ok: false, error: 'Weight exceeds safe integer milligram limit.' };
  }
  if (!allowZero && mg <= 0) {
    return { ok: false, error: 'Weight must be greater than 0.000 g.' };
  }
  if (mg > maxGrams * 1000) {
    return { ok: false, error: `Weight cannot exceed ${maxGrams} g in one entry.` };
  }
  return { ok: true, mg };
}

/**
 * Guard asserting an integer milligram value before writing to ledger.
 */
export function assertIntegerMg(mg: number, label = 'weight_mg'): number {
  if (!Number.isSafeInteger(mg)) {
    throw new Error(`Floating-point value blocked for ${label}: ${mg}`);
  }
  return mg;
}

/**
 * Strict touch/purity parts-per-thousand validation (100 to 1000 integer).
 */
export function parseStrictPurityPpt(
  raw: string
): { ok: true; ppt: number } | { ok: false; error: string } {
  const trimmed = raw.trim();
  if (!/^\d{3,4}$/.test(trimmed)) {
    return { ok: false, error: 'Purity (touch) must be a whole integer between 100 and 1000.' };
  }
  const ppt = Number(trimmed);
  if (!Number.isSafeInteger(ppt) || ppt < 100 || ppt > 1000) {
    return { ok: false, error: 'Purity (touch) must be between 100 and 1000 ppt.' };
  }
  return { ok: true, ppt };
}

/**
 * Sliding-window client-side rate limiter to prevent duplicate submissions / form spam.
 */
const rateBuckets = new Map<string, number[]>();

export function checkRateLimit(
  actionKey: string,
  maxRequests = 8,
  windowMs = 60_000
): { allowed: true } | { allowed: false; retryAfterSec: number } {
  const now = Date.now();
  const prev = (rateBuckets.get(actionKey) || []).filter((ts) => now - ts < windowMs);
  if (prev.length >= maxRequests) {
    const oldest = prev[0];
    const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
    rateBuckets.set(actionKey, prev);
    return { allowed: false, retryAfterSec };
  }
  prev.push(now);
  rateBuckets.set(actionKey, prev);
  return { allowed: true };
}

/**
 * Role Permission Matrix:
 * - jeweller (Owner): Full shop control (issue, return, settlements, rates, field notes, pilot)
 * - munim (Clerk): Can create issues, log returns, send nudges & chat; CANNOT finalise settlements, change shop gold rate, or edit Field Notes
 * - karigar (Artisan): Can counter-sign, contest, approve settlements, own Trust Profile consent, chat
 * - auditor (Read-Only Auditor / Association): Strictly read-only across all screens
 */
export const RolePermissions = {
  canIssueGold: (role: UserRole) => role === 'jeweller' || role === 'munim',
  canLogReturn: (role: UserRole) => role === 'jeweller' || role === 'munim',
  canEditShopRate: (role: UserRole) => role === 'jeweller',
  canApproveSettlementAsShop: (role: UserRole) => role === 'jeweller',
  canApproveSettlementAsKarigar: (role: UserRole) => role === 'karigar',
  canCounterSignAsKarigar: (role: UserRole) => role === 'karigar',
  canAccessFieldNotes: (role: UserRole) => role === 'jeweller',
  canManagePilot: (role: UserRole) => role === 'jeweller',
  isReadOnly: (role: UserRole) => role === 'auditor',
};

/**
 * Neutralize spreadsheet formula injection (=, +, -, @, tab, CR) when exporting CSV.
 */
export function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  const escaped = safe.replace(/"/g, '""');
  return `"${escaped}"`;
}

/**
 * Build a cryptographically signed JSON Audit Export for a single order.
 */
export function buildSignedOrderAuditJson(
  order: Order,
  orderEntries: LedgerEntry[],
  shopName: string
): string {
  const counterSigned = orderEntries.filter((e) => e.status === 'COUNTERSIGNED');
  const statementHash = computeStatementHashSync(counterSigned.map((e) => e.hash));
  const exportedAt = new Date().toISOString();
  const payload = {
    schema: 'karigartrust.order-audit.v1',
    exportedAt,
    shopName,
    order: {
      id: order.id,
      code: order.code,
      category: order.category,
      dueDate: order.dueDate,
      agreedGhatPct: order.agreedGhatPct,
      status: order.status,
    },
    entries: orderEntries.map((e) => ({
      id: e.id,
      type: e.type,
      weight_mg: e.weight_mg,
      purity_ppt: e.purity_ppt,
      fine_mg: e.fine_mg,
      status: e.status,
      timestamp: e.timestamp,
      prevHash: e.prevHash,
      hash: e.hash,
    })),
    statementHash,
  };
  const bundleDigest = sha256Sync(JSON.stringify(payload));
  return JSON.stringify(
    {
      ...payload,
      auditBundleSha256: bundleDigest,
      verifyUrl: `${window.location.origin}/verify?hash=${statementHash}`,
    },
    null,
    2
  );
}
