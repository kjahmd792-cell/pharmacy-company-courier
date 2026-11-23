GRANT SELECT ON public.companies TO authenticated;
GRANT SELECT ON public.company_members TO authenticated;
GRANT ALL ON public.companies TO service_role;
GRANT ALL ON public.company_members TO service_role;
GRANT ALL ON public.company_invites TO service_role;

CREATE POLICY "Members read their own membership" ON public.company_members
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Members read their company" ON public.companies
  FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.company_members m WHERE m.company_id = companies.id AND m.user_id = auth.uid()));

CREATE OR REPLACE FUNCTION public.get_my_account()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_uid uuid := auth.uid(); m public.company_members; c public.companies; v_name text;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'NOT_AUTHENTICATED'; END IF;
  SELECT * INTO m FROM public.company_members WHERE user_id = v_uid LIMIT 1;
  IF FOUND THEN
    SELECT * INTO c FROM public.companies WHERE id = m.company_id;
    IF m.role = 'driver' THEN
      SELECT full_name INTO v_name FROM public.driver_profiles WHERE user_id = v_uid;
      RETURN jsonb_build_object('kind','driver','companyId',c.id,'companyName',c.name,'memberRole',m.role,'name',coalesce(v_name,''));
    END IF;
    RETURN jsonb_build_object('kind','company','companyId',c.id,'companyName',c.name,'memberRole',m.role,'name','');
  END IF;
  SELECT pharmacy_name INTO v_name FROM public.pharmacy_profiles WHERE user_id = v_uid;
  IF FOUND THEN RETURN jsonb_build_object('kind','pharmacy','name',v_name); END IF;
  RETURN jsonb_build_object('kind','none');
END $$;

CREATE OR REPLACE FUNCTION public.create_company(p_name text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_uid uuid := auth.uid(); v_id text; v_name text := left(btrim(coalesce(p_name,'')),100);
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'NOT_AUTHENTICATED'; END IF;
  IF char_length(v_name) < 2 THEN RAISE EXCEPTION 'INVALID_INPUT'; END IF;
  IF EXISTS (SELECT 1 FROM public.company_members WHERE user_id = v_uid) OR EXISTS (SELECT 1 FROM public.pharmacy_profiles WHERE user_id = v_uid) THEN
    RAISE EXCEPTION 'ACCOUNT_EXISTS';
  END IF;
  v_id := 'CO-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,10));
  INSERT INTO public.companies (id, name, owner_user_id) VALUES (v_id, v_name, v_uid);
  INSERT INTO public.company_members (user_id, company_id, role) VALUES (v_uid, v_id, 'owner');
  INSERT INTO public.user_roles (user_id, role) VALUES (v_uid, 'company') ON CONFLICT DO NOTHING;
  RETURN v_id;
END $$;

CREATE OR REPLACE FUNCTION public.create_company_invite(p_role text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_uid uuid := auth.uid(); m public.company_members; v_code text;
BEGIN
  SELECT * INTO m FROM public.company_members WHERE user_id = v_uid AND role = 'owner';
  IF NOT FOUND THEN RAISE EXCEPTION 'FORBIDDEN'; END IF;
  IF p_role NOT IN ('inventory','orders','dispatcher','driver') THEN RAISE EXCEPTION 'INVALID_INPUT'; END IF;
  v_code := upper(substr(replace(gen_random_uuid()::text,'-',''),1,8));
  INSERT INTO public.company_invites (id, company_id, code_hash, role, created_by, expires_at)
  VALUES ('INV-' || replace(gen_random_uuid()::text,'-',''), m.company_id, encode(sha256(convert_to(v_code,'UTF8')),'hex'), p_role, v_uid, now() + interval '7 days');
  RETURN v_code;
END $$;

CREATE OR REPLACE FUNCTION public.redeem_company_invite(p_code text, p_full_name text, p_phone text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_uid uuid := auth.uid(); i public.company_invites;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'NOT_AUTHENTICATED'; END IF;
  IF EXISTS (SELECT 1 FROM public.company_members WHERE user_id = v_uid) OR EXISTS (SELECT 1 FROM public.pharmacy_profiles WHERE user_id = v_uid) THEN
    RAISE EXCEPTION 'ACCOUNT_EXISTS';
  END IF;
  SELECT * INTO i FROM public.company_invites
   WHERE code_hash = encode(sha256(convert_to(upper(btrim(coalesce(p_code,''))),'UTF8')),'hex')
     AND redeemed_by IS NULL AND expires_at > now() FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'INVALID_CODE'; END IF;
  IF i.role = 'driver' THEN
    IF length(btrim(coalesce(p_full_name,''))) < 2 OR length(btrim(coalesce(p_phone,''))) < 7 THEN RAISE EXCEPTION 'INVALID_INPUT'; END IF;
    INSERT INTO public.driver_profiles (user_id, full_name, phone) VALUES (v_uid, left(btrim(p_full_name),120), left(btrim(p_phone),30))
      ON CONFLICT (user_id) DO UPDATE SET full_name = EXCLUDED.full_name, phone = EXCLUDED.phone, updated_at = now();
    INSERT INTO public.user_roles (user_id, role) VALUES (v_uid, 'driver') ON CONFLICT DO NOTHING;
  ELSE
    INSERT INTO public.user_roles (user_id, role) VALUES (v_uid, 'company') ON CONFLICT DO NOTHING;
  END IF;
  INSERT INTO public.company_members (user_id, company_id, role) VALUES (v_uid, i.company_id, i.role);
  UPDATE public.company_invites SET redeemed_by = v_uid, redeemed_at = now() WHERE id = i.id;
  RETURN jsonb_build_object('role', i.role);
END $$;

REVOKE ALL ON FUNCTION public.get_my_account() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.create_company(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.create_company_invite(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.redeem_company_invite(text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_account() TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_company(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_company_invite(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.redeem_company_invite(text, text, text) TO authenticated;