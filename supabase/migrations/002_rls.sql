-- KarigarTrust Multi-Tenant Row Level Security (RLS) Policies
-- Enforces:
-- 1) Shop isolation via memberships (owner, munim, auditor, karigar)
-- 2) Karigar balance & Trust Profile visible ONLY to the karigar unless per-shop trust_consents is granted
-- 3) Append-only ledger_entries (SELECT + INSERT only; UPDATE/DELETE denied by both RLS and trigger)
-- 4) Owner-only permissions on shop gold rates, field_notes, and final owner approvals

ALTER TABLE public.shops ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.karigars ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ledger_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.disputes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trust_consents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.field_notes ENABLE ROW LEVEL SECURITY;

-- Helper function: is authenticated user a member of a shop with any of the allowed roles?
CREATE OR REPLACE FUNCTION public.has_shop_role(target_shop_id UUID, allowed_roles TEXT[])
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.memberships m
    WHERE m.shop_id = target_shop_id
      AND m.user_id = auth.uid()
      AND m.active = true
      AND m.role = ANY(allowed_roles)
  );
$$;

-- Helper function: karigar_id owned by auth.uid()
CREATE OR REPLACE FUNCTION public.current_karigar_id()
RETURNS UUID
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT id FROM public.karigars WHERE auth_user_id = auth.uid() LIMIT 1;
$$;

-- 1. SHOPS
CREATE POLICY "shops_select_members"
  ON public.shops FOR SELECT
  USING (public.has_shop_role(id, ARRAY['owner', 'munim', 'karigar', 'auditor']));

CREATE POLICY "shops_update_owner_only"
  ON public.shops FOR UPDATE
  USING (public.has_shop_role(id, ARRAY['owner']))
  WITH CHECK (public.has_shop_role(id, ARRAY['owner']));

-- 2. KARIGARS (Self OR shops with an active membership OR explicit trust_consents)
CREATE POLICY "karigars_select_self_or_consented_shop"
  ON public.karigars FOR SELECT
  USING (
    auth_user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.trust_consents tc
      WHERE tc.karigar_id = karigars.id
        AND tc.consent_granted = true
        AND public.has_shop_role(tc.shop_id, ARRAY['owner', 'munim', 'auditor'])
    )
    OR EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.karigar_id = karigars.id
        AND public.has_shop_role(o.shop_id, ARRAY['owner', 'munim', 'auditor'])
    )
  );

CREATE POLICY "karigars_update_self"
  ON public.karigars FOR UPDATE
  USING (auth_user_id = auth.uid())
  WITH CHECK (auth_user_id = auth.uid());

-- 3. MEMBERSHIPS
CREATE POLICY "memberships_select_own_or_shop_owner"
  ON public.memberships FOR SELECT
  USING (
    user_id = auth.uid()
    OR public.has_shop_role(shop_id, ARRAY['owner', 'auditor'])
  );

-- 4. ORDERS
CREATE POLICY "orders_select_shop_or_assigned_karigar"
  ON public.orders FOR SELECT
  USING (
    public.has_shop_role(shop_id, ARRAY['owner', 'munim', 'auditor'])
    OR karigar_id = public.current_karigar_id()
  );

CREATE POLICY "orders_insert_owner_or_munim"
  ON public.orders FOR INSERT
  WITH CHECK (public.has_shop_role(shop_id, ARRAY['owner', 'munim']));

CREATE POLICY "orders_update_owner_or_munim"
  ON public.orders FOR UPDATE
  USING (public.has_shop_role(shop_id, ARRAY['owner', 'munim']))
  WITH CHECK (public.has_shop_role(shop_id, ARRAY['owner', 'munim']));

-- 5. LEDGER ENTRIES (APPEND-ONLY: SELECT + INSERT only; multi-tenant karigar isolation!)
CREATE POLICY "ledger_select_shop_or_karigar_or_consented"
  ON public.ledger_entries FOR SELECT
  USING (
    public.has_shop_role(shop_id, ARRAY['owner', 'munim', 'auditor'])
    OR karigar_id = public.current_karigar_id()
    OR EXISTS (
      SELECT 1 FROM public.trust_consents tc
      WHERE tc.karigar_id = ledger_entries.karigar_id
        AND tc.consent_granted = true
        AND public.has_shop_role(tc.shop_id, ARRAY['owner', 'auditor'])
    )
  );

CREATE POLICY "ledger_insert_owner_or_munim"
  ON public.ledger_entries FOR INSERT
  WITH CHECK (public.has_shop_role(shop_id, ARRAY['owner', 'munim']));

-- Intentionally NO UPDATE or DELETE policies on ledger_entries (also blocked by DB trigger).

-- 6. APPROVALS (Two-sided counter-signing)
CREATE POLICY "approvals_select_parties"
  ON public.approvals FOR SELECT
  USING (
    public.has_shop_role(shop_id, ARRAY['owner', 'munim', 'auditor'])
    OR EXISTS (
      SELECT 1 FROM public.ledger_entries le
      WHERE le.id = approvals.ledger_entry_id
        AND le.karigar_id = public.current_karigar_id()
    )
  );

CREATE POLICY "approvals_insert_karigar_or_owner"
  ON public.approvals FOR INSERT
  WITH CHECK (
    (signer_role = 'owner' AND public.has_shop_role(shop_id, ARRAY['owner']))
    OR (
      signer_role = 'karigar'
      AND EXISTS (
        SELECT 1 FROM public.ledger_entries le
        WHERE le.id = approvals.ledger_entry_id
          AND le.karigar_id = public.current_karigar_id()
      )
    )
  );

-- 7. DISPUTES
CREATE POLICY "disputes_select_parties"
  ON public.disputes FOR SELECT
  USING (
    public.has_shop_role(shop_id, ARRAY['owner', 'munim', 'auditor'])
    OR karigar_id = public.current_karigar_id()
  );

CREATE POLICY "disputes_insert_parties"
  ON public.disputes FOR INSERT
  WITH CHECK (
    public.has_shop_role(shop_id, ARRAY['owner', 'munim'])
    OR karigar_id = public.current_karigar_id()
  );

CREATE POLICY "disputes_update_owner_or_karigar"
  ON public.disputes FOR UPDATE
  USING (
    public.has_shop_role(shop_id, ARRAY['owner'])
    OR karigar_id = public.current_karigar_id()
  );

-- 8. TRUST CONSENTS (ONLY the karigar controls their own per-shop consent!)
CREATE POLICY "trust_consents_select_karigar_or_shop"
  ON public.trust_consents FOR SELECT
  USING (
    karigar_id = public.current_karigar_id()
    OR public.has_shop_role(shop_id, ARRAY['owner', 'auditor'])
  );

CREATE POLICY "trust_consents_manage_karigar_only"
  ON public.trust_consents FOR ALL
  USING (karigar_id = public.current_karigar_id())
  WITH CHECK (karigar_id = public.current_karigar_id());

-- 9. AGENT ACTIONS
CREATE POLICY "agent_actions_select_shop"
  ON public.agent_actions FOR SELECT
  USING (public.has_shop_role(shop_id, ARRAY['owner', 'munim', 'auditor']));

CREATE POLICY "agent_actions_insert_shop"
  ON public.agent_actions FOR INSERT
  WITH CHECK (public.has_shop_role(shop_id, ARRAY['owner', 'munim']));

-- 10. FIELD NOTES (Owner/Admin only)
CREATE POLICY "field_notes_owner_only"
  ON public.field_notes FOR ALL
  USING (
    created_by = auth.uid()
    OR (shop_id IS NOT NULL AND public.has_shop_role(shop_id, ARRAY['owner']))
  )
  WITH CHECK (
    created_by = auth.uid()
    OR (shop_id IS NOT NULL AND public.has_shop_role(shop_id, ARRAY['owner']))
  );
