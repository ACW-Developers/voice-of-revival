ALTER TABLE public.events ADD COLUMN price_student_cents integer CHECK (price_student_cents IS NULL OR price_student_cents >= 0);
ALTER TABLE public.events ADD COLUMN price_couple_cents integer CHECK (price_couple_cents IS NULL OR price_couple_cents >= 0);
ALTER TABLE public.events ADD COLUMN price_honorable_couple_cents integer CHECK (price_honorable_couple_cents IS NULL OR price_honorable_couple_cents >= 0);
ALTER TABLE public.events ADD COLUMN hidden_ticket_types text[] NOT NULL DEFAULT '{}';

DO $$
DECLARE c record;
BEGIN
  FOR c IN SELECT conname FROM pg_constraint WHERE conrelid = 'public.tickets'::regclass AND contype = 'c' AND pg_get_constraintdef(oid) LIKE '%ticket_type%' LOOP
    EXECUTE format('ALTER TABLE public.tickets DROP CONSTRAINT %I', c.conname);
  END LOOP;
END $$;
ALTER TABLE public.tickets ADD CONSTRAINT tickets_ticket_type_check CHECK (ticket_type IN ('student','general','couple','honorable','honorable_couple','sponsor'));

CREATE OR REPLACE FUNCTION public.record_ticket(p_secret text, p_session_id text, p_event_id uuid, p_quantity integer, p_amount integer, p_currency text, p_name text, p_email text, p_ticket_type text)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'extensions'
AS $function$
DECLARE t public.tickets; e record;
BEGIN
  IF NOT public.payment_recording_authorized(p_secret) THEN RAISE EXCEPTION 'forbidden'; END IF;
  IF p_ticket_type NOT IN ('student','general','couple','honorable','honorable_couple','sponsor') THEN RAISE EXCEPTION 'invalid ticket type'; END IF;
  SELECT * INTO t FROM public.tickets WHERE stripe_session_id = p_session_id;
  IF NOT FOUND THEN
    INSERT INTO public.tickets(event_id, stripe_session_id, buyer_name, buyer_email, quantity, amount_cents, currency, ticket_type)
    VALUES (p_event_id, p_session_id, p_name, p_email, p_quantity, p_amount, p_currency, p_ticket_type)
    ON CONFLICT (stripe_session_id) DO NOTHING RETURNING * INTO t;
    IF t.id IS NOT NULL THEN
      UPDATE public.events SET tickets_sold = tickets_sold + p_quantity WHERE id = p_event_id;
    ELSE
      SELECT * INTO t FROM public.tickets WHERE stripe_session_id = p_session_id;
    END IF;
  END IF;
  SELECT title, starts_at, venue INTO e FROM public.events WHERE id = t.event_id;
  RETURN jsonb_build_object('ticket', to_jsonb(t), 'event', jsonb_build_object('title', e.title, 'starts_at', e.starts_at, 'venue', e.venue));
END $function$;