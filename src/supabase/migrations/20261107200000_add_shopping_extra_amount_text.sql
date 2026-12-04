alter table public.shopping_list_extras
  add column amount_text text check (char_length(amount_text) <= 200 and amount_text ~ '[^[:space:]]'
    and strpos(amount_text, chr(10)) = 0 and strpos(amount_text, chr(13)) = 0);

grant update (amount_text) on public.shopping_list_extras to authenticated;
