-- KarigarTrust Multi-Tenant Postgres Schema (Supabase)
-- Exact integer milligrams (BIGINT), SHA-256 hash chain, and strictly append-only ledger_entries.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Shops (Jewellers)
CREATE TABLE IF NOT EXISTS public.shops (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  city TEXT NOT NULL,
  cluster TEXT NOT NULL DEFAULT 'Laxmi Road, Pune',
  gold_rate_22k_inr INTEGER NOT NULL DEFAULT 7250 CHECK (gold_rate_22k_inr >= 1000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Karigars (Multi-shop artisans; auth_user_id maps to auth.users phone OTP login)
CREATE TABLE IF NOT EXISTS public.karigars (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  name_devanagari TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL UNIQUE,
  preferred_language TEXT NOT NULL DEFAULT 'hi' CHECK (preferred_language IN ('en', 'hi', 'mr')),
  specialties TEXT[] NOT NULL DEFAULT ARRAY['chain'],
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Memberships (Multi-tenant access control: owner | munim | karigar | auditor)
CREATE TABLE IF NOT EXISTS public.memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  karigar_id UUID REFERENCES public.karigars(id) ON DELETE SET NULL,
  role TEXT NOT NULL CHECK (role IN ('owner', 'munim', 'karigar', 'auditor')),
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (shop_id, user_id, role)
);

-- 4. Orders
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
  karigar_id UUID NOT NULL REFERENCES public.karigars(id) ON DELETE RESTRICT,
  code TEXT NOT NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('chain', 'bangle', 'necklace', 'filigree', 'casting', 'ring')),
  occasion TEXT NOT NULL DEFAULT '',
  due_date DATE NOT NULL,
  agreed_ghat_pct NUMERIC(5,2) NOT NULL CHECK (agreed_ghat_pct >= 0 AND agreed_ghat_pct <= 25),
  labour_rate_inr INTEGER NOT NULL DEFAULT 0 CHECK (labour_rate_inr >= 0),
  labour_basis TEXT NOT NULL DEFAULT 'per_gram' CHECK (labour_basis IN ('per_gram', 'per_piece')),
  piece_count INTEGER NOT NULL DEFAULT 1 CHECK (piece_count >= 1),
  status TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'IN_PROGRESS', 'READY', 'SETTLED', 'DISPUTED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (shop_id, code)
);

-- 5. Ledger Entries (STRICTLY APPEND-ONLY: integer milligrams, SHA-256 hash chain)
CREATE TABLE IF NOT EXISTS public.ledger_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE RESTRICT,
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE RESTRICT,
  karigar_id UUID NOT NULL REFERENCES public.karigars(id) ON DELETE RESTRICT,
  entry_type TEXT NOT NULL CHECK (
    entry_type IN (
      'ISSUE',
      'RETURN_ITEM',
      'RETURN_SCRAP',
      'GHAT_AGREEMENT',
      'GHAT_APPROVED',
      'SETTLEMENT_GOLD',
      'SETTLEMENT_CASH',
      'DISPUTE_ADJUSTMENT'
    )
  ),
  weight_mg BIGINT NOT NULL CHECK (weight_mg >= 0),
  purity_ppt INTEGER NOT NULL CHECK (purity_ppt >= 0 AND purity_ppt <= 1000),
  fine_mg BIGINT NOT NULL CHECK (fine_mg >= 0),
  notes TEXT NOT NULL DEFAULT '',
  scale_photo_url TEXT,
  status TEXT NOT NULL DEFAULT 'AWAITING_COUNTERSIGN' CHECK (
    status IN ('DRAFT', 'AWAITING_COUNTERSIGN', 'COUNTERSIGNED', 'CONTESTED')
  ),
  created_by UUID REFERENCES auth.users(id),
  prev_hash TEXT NOT NULL,
  entry_hash TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Append-only enforcement trigger: NEVER allow UPDATE or DELETE on ledger_entries!
-- Corrections or counter-sign receipts are recorded as new approval rows or adjustment entries.
CREATE OR REPLACE FUNCTION public.block_ledger_mutation()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'ledger_entries is strictly append-only; UPDATE and DELETE are prohibited. Insert a new approval or DISPUTE_ADJUSTMENT entry instead.';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_block_ledger_update_delete ON public.ledger_entries;
CREATE TRIGGER trg_block_ledger_update_delete
  BEFORE UPDATE OR DELETE ON public.ledger_entries
  FOR EACH ROW
  EXECUTE FUNCTION public.block_ledger_mutation();

-- 6. Approvals (Two-sided counter-signatures stored separately so ledger_entries remains immutable)
CREATE TABLE IF NOT EXISTS public.approvals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
  ledger_entry_id UUID NOT NULL REFERENCES public.ledger_entries(id) ON DELETE RESTRICT,
  signer_user_id UUID REFERENCES auth.users(id),
  signer_role TEXT NOT NULL CHECK (signer_role IN ('owner', 'munim', 'karigar')),
  decision TEXT NOT NULL CHECK (decision IN ('COUNTERSIGNED', 'CONTESTED', 'REWEIGH_REQUESTED')),
  otp_verified BOOLEAN NOT NULL DEFAULT false,
  signature_hash TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  signed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. Disputes
CREATE TABLE IF NOT EXISTS public.disputes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE RESTRICT,
  ledger_entry_id UUID NOT NULL REFERENCES public.ledger_entries(id) ON DELETE RESTRICT,
  karigar_id UUID NOT NULL REFERENCES public.karigars(id) ON DELETE RESTRICT,
  reason TEXT NOT NULL CHECK (reason IN ('weight', 'purity', 'design', 'date', 'ghat')),
  jeweller_claim_mg BIGINT NOT NULL DEFAULT 0,
  karigar_claim_mg BIGINT NOT NULL DEFAULT 0,
  difference_mg BIGINT NOT NULL DEFAULT 0,
  suggested_resolution TEXT NOT NULL DEFAULT '',
  jeweller_accepted BOOLEAN NOT NULL DEFAULT false,
  karigar_accepted BOOLEAN NOT NULL DEFAULT false,
  status TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'RESOLVED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 8. Trust Consents (Karigar-owned per-shop DPDP consent toggle)
CREATE TABLE IF NOT EXISTS public.trust_consents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  karigar_id UUID NOT NULL REFERENCES public.karigars(id) ON DELETE CASCADE,
  shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
  consent_granted BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (karigar_id, shop_id)
);

-- 9. Agent Actions (Transparent, contestable audit log of all 7 agents)
CREATE TABLE IF NOT EXISTS public.agent_actions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
  agent_name TEXT NOT NULL,
  summary TEXT NOT NULL,
  reasoning TEXT NOT NULL,
  human_gate TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PROPOSED' CHECK (status IN ('PROPOSED', 'APPROVED', 'CONTESTED', 'COMPUTED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 10. Field Notes (Owner/admin MSME discovery interviews — zero fabricated rows)
CREATE TABLE IF NOT EXISTS public.field_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id UUID REFERENCES public.shops(id) ON DELETE SET NULL,
  created_by UUID REFERENCES auth.users(id),
  interview_date DATE NOT NULL,
  cluster TEXT NOT NULL,
  respondent_role TEXT NOT NULL CHECK (respondent_role IN ('jeweller', 'karigar')),
  years_in_trade INTEGER NOT NULL DEFAULT 0,
  counterparty_count INTEGER NOT NULL DEFAULT 0,
  monthly_gold_volume_g NUMERIC(10,2) NOT NULL DEFAULT 0,
  current_tracking TEXT NOT NULL DEFAULT '',
  usual_ghat_by_design TEXT NOT NULL DEFAULT '',
  disputes_per_year NUMERIC(6,2) NOT NULL DEFAULT 0,
  avg_payment_delay_days INTEGER NOT NULL DEFAULT 0,
  biggest_pain TEXT NOT NULL DEFAULT '',
  willingness_to_pay_inr INTEGER NOT NULL DEFAULT 0,
  quotes TEXT NOT NULL DEFAULT '',
  product_change_caused TEXT NOT NULL DEFAULT '',
  linked_feature TEXT NOT NULL DEFAULT '',
  change_status TEXT NOT NULL DEFAULT 'Idea' CHECK (change_status IN ('Idea', 'Built', 'Validated')),
  is_sample BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable Realtime for live two-device counter-signing
ALTER PUBLICATION supabase_realtime ADD TABLE public.ledger_entries;
ALTER PUBLICATION supabase_realtime ADD TABLE public.approvals;
ALTER PUBLICATION supabase_realtime ADD TABLE public.disputes;
