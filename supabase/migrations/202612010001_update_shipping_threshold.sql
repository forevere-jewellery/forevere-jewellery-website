-- Keep the database order total in sync with the store's ₹499 free-shipping threshold.
-- This preserves the existing create_order function and changes only its shipping rule.
do $$
declare
  v_signature regprocedure := to_regprocedure('public.create_order(uuid,uuid,text,text)');
  v_definition text;
  v_old_rule text := 'if v_subtotal < 2500 then v_total := v_total + 100; end if;';
  v_new_rule text := 'if v_subtotal < 499 then v_total := v_total + 100; end if;';
begin
  if v_signature is null then
    raise exception 'public.create_order(uuid, uuid, text, text) was not found';
  end if;

  v_definition := pg_get_functiondef(v_signature);
  if position(v_old_rule in v_definition) > 0 then
    execute replace(v_definition, v_old_rule, v_new_rule);
  elsif position(v_new_rule in v_definition) = 0 then
    raise exception 'The create_order shipping rule did not match the expected old or new threshold';
  end if;
end;
$$;
