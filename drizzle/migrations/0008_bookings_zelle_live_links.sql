ALTER TABLE public.events ADD COLUMN zelle_qr_url text;
UPDATE public.events SET zelle_qr_url = 'default';

CREATE TABLE public.ticket_bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  access_token uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE DEFAULT ('VOR-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  name text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL DEFAULT '',
  ticket_type text NOT NULL,
  quantity integer NOT NULL CHECK (quantity BETWEEN 1 AND 10),
  amount_cents integer NOT NULL CHECK (amount_cents > 0),
  currency text NOT NULL,
  payment_method text NOT NULL DEFAULT 'physical' CHECK (payment_method IN ('physical','zelle')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','paid','cancelled')),
  ticket_id uuid REFERENCES public.tickets(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz,
  reviewed_by uuid
);
CREATE INDEX ticket_bookings_event_id_idx ON public.ticket_bookings (event_id);
CREATE INDEX ticket_bookings_ticket_id_idx ON public.ticket_bookings (ticket_id);
CREATE INDEX ticket_bookings_created_idx ON public.ticket_bookings (created_at DESC, id);
GRANT SELECT ON public.ticket_bookings TO authenticated;
GRANT ALL ON public.ticket_bookings TO service_role;
ALTER TABLE public.ticket_bookings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read bookings" ON public.ticket_bookings FOR SELECT TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));

CREATE FUNCTION public.create_ticket_booking(p_event_id uuid, p_ticket_type text, p_quantity integer, p_name text, p_email text, p_phone text, p_method text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE e public.events; unit integer; b public.ticket_bookings;
BEGIN
  p_name := btrim(coalesce(p_name, '')); p_email := lower(btrim(coalesce(p_email, ''))); p_phone := btrim(coalesce(p_phone, ''));
  IF length(p_name) NOT BETWEEN 1 AND 100 OR length(p_email) > 255 OR p_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' OR length(p_phone) > 30
     OR p_quantity IS NULL OR p_quantity NOT BETWEEN 1 AND 10 OR p_method NOT IN ('physical','zelle') THEN
    RAISE EXCEPTION 'Please check your booking details.';
  END IF;
  SELECT * INTO e FROM public.events WHERE id = p_event_id AND published;
  IF NOT FOUND THEN RAISE EXCEPTION 'Event not found.'; END IF;
  IF p_method = 'zelle' AND e.zelle_qr_url IS NULL THEN RAISE EXCEPTION 'Zelle is not available for this event.'; END IF;
  IF p_ticket_type = ANY(e.hidden_ticket_types) THEN unit := NULL;
  ELSE unit := CASE p_ticket_type
    WHEN 'general' THEN e.price_cents WHEN 'student' THEN e.price_student_cents WHEN 'couple' THEN e.price_couple_cents
    WHEN 'honorable' THEN e.price_honorable_cents WHEN 'honorable_couple' THEN e.price_honorable_couple_cents
    WHEN 'sponsor' THEN e.price_sponsor_cents END;
  END IF;
  IF unit IS NULL OR unit <= 0 THEN RAISE EXCEPTION 'This ticket type is not available.'; END IF;
  IF e.capacity - e.tickets_sold < p_quantity THEN RAISE EXCEPTION 'Not enough tickets left.'; END IF;
  INSERT INTO public.ticket_bookings(event_id, name, email, phone, ticket_type, quantity, amount_cents, currency, payment_method)
  VALUES (e.id, p_name, p_email, p_phone, p_ticket_type, p_quantity, unit * p_quantity, e.currency, p_method) RETURNING * INTO b;
  RETURN jsonb_build_object('reference', b.reference, 'access_token', b.access_token, 'amount_cents', b.amount_cents, 'currency', b.currency);
END $$;

CREATE FUNCTION public.get_ticket_booking(p_token uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE b public.ticket_bookings; e public.events; receipt uuid;
BEGIN
  SELECT * INTO b FROM public.ticket_bookings WHERE access_token = p_token;
  IF NOT FOUND THEN RETURN NULL; END IF;
  SELECT * INTO e FROM public.events WHERE id = b.event_id;
  IF b.status = 'paid' THEN
    SELECT r.access_token INTO receipt FROM public.payment_receipts r WHERE r.kind = 'ticket' AND r.source_id = b.ticket_id;
  END IF;
  RETURN jsonb_build_object('reference', b.reference, 'status', b.status, 'name', b.name, 'ticket_type', b.ticket_type,
    'quantity', b.quantity, 'amount_cents', b.amount_cents, 'currency', b.currency, 'payment_method', b.payment_method,
    'created_at', b.created_at, 'receipt_token', receipt,
    'event', jsonb_build_object('title', e.title, 'starts_at', e.starts_at, 'venue', e.venue, 'zelle_qr_url', e.zelle_qr_url));
END $$;

CREATE FUNCTION public.review_ticket_booking(p_booking_id uuid, p_action text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE b public.ticket_bookings; e public.events; tid uuid;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Administrator access required'; END IF;
  IF p_action NOT IN ('paid','cancelled') THEN RAISE EXCEPTION 'Invalid action'; END IF;
  SELECT * INTO b FROM public.ticket_bookings WHERE id = p_booking_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Booking not found'; END IF;
  IF b.status <> 'pending' THEN RAISE EXCEPTION 'This booking is already %.', b.status; END IF;
  IF p_action = 'paid' THEN
    SELECT * INTO e FROM public.events WHERE id = b.event_id FOR UPDATE;
    IF e.capacity - e.tickets_sold < b.quantity THEN RAISE EXCEPTION 'Not enough tickets left for this event.'; END IF;
    INSERT INTO public.tickets(event_id, stripe_session_id, buyer_name, buyer_email, quantity, amount_cents, currency, ticket_type)
    VALUES (b.event_id, 'booking_' || b.reference, b.name, b.email, b.quantity, b.amount_cents, b.currency, b.ticket_type) RETURNING id INTO tid;
    UPDATE public.events SET tickets_sold = tickets_sold + b.quantity WHERE id = b.event_id;
  END IF;
  UPDATE public.ticket_bookings SET status = p_action, ticket_id = tid, reviewed_at = now(), reviewed_by = auth.uid() WHERE id = b.id;
  RETURN jsonb_build_object('status', p_action, 'reference', b.reference);
END $$;

REVOKE EXECUTE ON FUNCTION public.review_ticket_booking(uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.review_ticket_booking(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_ticket_booking(uuid, text, integer, text, text, text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_ticket_booking(uuid) TO anon, authenticated;

CREATE TABLE public.live_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL DEFAULT '' CHECK (length(title) <= 150),
  url text NOT NULL CHECK (url ~* '^https://[^\s]+$' AND length(url) <= 500),
  is_active boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX live_links_one_active ON public.live_links ((true)) WHERE is_active;
GRANT SELECT ON public.live_links TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.live_links TO authenticated;
GRANT ALL ON public.live_links TO service_role;
ALTER TABLE public.live_links ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public reads active live link" ON public.live_links FOR SELECT TO anon USING (is_active);
CREATE POLICY "Signed-in read live links" ON public.live_links FOR SELECT TO authenticated
  USING (is_active OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins insert live links" ON public.live_links FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins update live links" ON public.live_links FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins delete live links" ON public.live_links FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));

CREATE FUNCTION public.live_links_single_active() RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF NEW.is_active THEN UPDATE public.live_links SET is_active = false WHERE is_active AND id <> NEW.id; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER live_links_single_active BEFORE INSERT OR UPDATE OF is_active ON public.live_links
  FOR EACH ROW EXECUTE FUNCTION public.live_links_single_active();