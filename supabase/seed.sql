-- Optional Demo Seed for Supabase (Pune Sarafa Walkthrough)
-- Note: field_notes is intentionally left empty (0 rows) — never fabricate MSME interviews.

INSERT INTO public.shops (id, name, city, cluster, gold_rate_22k_inr)
VALUES
  ('11111111-1111-4111-8111-111111111111', 'Deshpande Jewellers', 'Pune', 'Laxmi Road, Pune', 7250),
  ('22222222-2222-4222-8222-222222222222', 'Gadgil Heritage Saraf', 'Pune', 'Raviwar Peth, Pune', 7250)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.karigars (id, name, name_devanagari, phone, preferred_language, specialties)
VALUES
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', 'Ramesh Sutar', 'रमेश सुतार', '+919822041108', 'mr', ARRAY['chain', 'bangle']),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2', 'Prakash Sonar', 'प्रकाश सोनार', '+919823155219', 'mr', ARRAY['chain', 'casting']),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3', 'Iqbal Shaikh', 'इक़बाल शेख', '+919765088432', 'hi', ARRAY['necklace', 'filigree']),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa4', 'Vijay Kamble', 'विजय कांबळे', '+919422519044', 'mr', ARRAY['ring', 'bangle'])
ON CONFLICT (phone) DO NOTHING;

-- Per-shop Karigar Trust Consents (Ramesh & Iqbal opted in for Deshpande; private from Gadgil)
INSERT INTO public.trust_consents (karigar_id, shop_id, consent_granted)
VALUES
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', '11111111-1111-4111-8111-111111111111', true),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', '22222222-2222-4222-8222-222222222222', false),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3', '11111111-1111-4111-8111-111111111111', true)
ON CONFLICT (karigar_id, shop_id) DO NOTHING;
