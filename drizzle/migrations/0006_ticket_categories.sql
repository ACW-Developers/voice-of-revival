ALTER TABLE public.events ADD COLUMN price_honorable_cents integer CHECK (price_honorable_cents IS NULL OR price_honorable_cents >= 0);
ALTER TABLE public.events ADD COLUMN price_sponsor_cents integer CHECK (price_sponsor_cents IS NULL OR price_sponsor_cents >= 0);
ALTER TABLE public.tickets ADD COLUMN ticket_type text NOT NULL DEFAULT 'general' CHECK (ticket_type IN ('general','honorable','sponsor'));

CREATE OR REPLACE FUNCTION public.record_ticket(p_secret text, p_session_id text, p_event_id uuid, p_quantity integer, p_amount integer, p_currency text, p_name text, p_email text, p_ticket_type text)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'extensions'
AS $function$
DECLARE t public.tickets; e record;
BEGIN
  IF NOT public.payment_recording_authorized(p_secret) THEN RAISE EXCEPTION 'forbidden'; END IF;
  IF p_ticket_type NOT IN ('general','honorable','sponsor') THEN RAISE EXCEPTION 'invalid ticket type'; END IF;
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
REVOKE ALL ON FUNCTION public.record_ticket(text,text,uuid,integer,integer,text,text,text,text) FROM public;
GRANT EXECUTE ON FUNCTION public.record_ticket(text,text,uuid,integer,integer,text,text,text,text) TO anon, authenticated, service_role;