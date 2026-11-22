CREATE TYPE public.app_role AS ENUM ('company', 'pharmacy', 'driver');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read their own roles" ON public.user_roles FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

INSERT INTO public.user_roles (user_id, role)
SELECT user_id, 'pharmacy'::public.app_role FROM public.pharmacy_profiles
ON CONFLICT DO NOTHING;

CREATE TABLE public.driver_profiles (
  user_id uuid PRIMARY KEY,
  full_name text NOT NULL,
  phone text NOT NULL,
  vehicle text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.driver_profiles TO authenticated;
GRANT ALL ON public.driver_profiles TO service_role;
ALTER TABLE public.driver_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Drivers read their own profile" ON public.driver_profiles FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Drivers read orders assigned to them" ON public.pharmacy_orders FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'driver') AND assigned_to = auth.uid()::text);

CREATE OR REPLACE FUNCTION public.complete_driver_registration(p_full_name text, p_phone text, p_vehicle text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not_authenticated'; END IF;
  IF public.has_role(auth.uid(), 'pharmacy') THEN RAISE EXCEPTION 'account_is_pharmacy'; END IF;
  IF length(trim(coalesce(p_full_name,''))) < 2 OR length(trim(coalesce(p_phone,''))) < 7 THEN RAISE EXCEPTION 'invalid_input'; END IF;
  INSERT INTO public.driver_profiles (user_id, full_name, phone, vehicle)
  VALUES (auth.uid(), left(trim(p_full_name),120), left(trim(p_phone),30), left(trim(coalesce(p_vehicle,'')),80))
  ON CONFLICT (user_id) DO UPDATE SET full_name = EXCLUDED.full_name, phone = EXCLUDED.phone, vehicle = EXCLUDED.vehicle, updated_at = now();
  INSERT INTO public.user_roles (user_id, role) VALUES (auth.uid(), 'driver') ON CONFLICT DO NOTHING;
END $$;

CREATE OR REPLACE FUNCTION public.driver_complete_delivery(p_order_id text, p_paid_cents integer, p_method text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE o public.pharmacy_orders;
BEGIN
  IF NOT public.has_role(auth.uid(), 'driver') THEN RAISE EXCEPTION 'forbidden'; END IF;
  SELECT * INTO o FROM public.pharmacy_orders WHERE id = p_order_id AND assigned_to = auth.uid()::text FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'order_not_found'; END IF;
  IF o.delivery_status = 'delivered' THEN RAISE EXCEPTION 'already_delivered'; END IF;
  IF p_paid_cents < 0 OR p_paid_cents > o.total_cents - o.paid_cents THEN RAISE EXCEPTION 'invalid_amount'; END IF;
  UPDATE public.pharmacy_orders SET
    delivery_status = 'delivered',
    paid_cents = o.paid_cents + p_paid_cents,
    payment_status = CASE WHEN o.paid_cents + p_paid_cents >= o.total_cents THEN 'paid' WHEN o.paid_cents + p_paid_cents > 0 THEN 'partial' ELSE o.payment_status END,
    delivery_proof = jsonb_build_object('deliveredAt', now(), 'method', left(coalesce(p_method,''),40), 'amountCents', p_paid_cents)
  WHERE id = p_order_id;
END $$;

REVOKE EXECUTE ON FUNCTION public.complete_driver_registration(text,text,text) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.driver_complete_delivery(text,integer,text) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.complete_driver_registration(text,text,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.driver_complete_delivery(text,integer,text) TO authenticated;

CREATE OR REPLACE FUNCTION public.grant_pharmacy_role() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN INSERT INTO public.user_roles (user_id, role) VALUES (NEW.user_id, 'pharmacy') ON CONFLICT DO NOTHING; RETURN NEW; END $$;
CREATE TRIGGER pharmacy_profile_role AFTER INSERT ON public.pharmacy_profiles FOR EACH ROW EXECUTE FUNCTION public.grant_pharmacy_role();