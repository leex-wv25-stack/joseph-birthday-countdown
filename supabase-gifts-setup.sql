-- Replace OWNER_EMAIL with the email used for your Supabase Auth account.
-- Run this once in the Supabase SQL Editor to enable owner-editable car gifts.

create table if not exists public.car_gifts (
  car_number integer primary key check (car_number between 1 and 11),
  available_on date not null,
  gift_title text not null default '',
  gift_description text not null default '',
  radio_message text not null default '',
  radio_path text,
  updated_at timestamptz not null default now()
);

alter table public.car_gifts
  add column if not exists radio_message text not null default '',
  add column if not exists radio_path text;

alter table public.car_gifts enable row level security;
grant select, insert, update on public.car_gifts to anon, authenticated;

drop policy if exists "public sees released car gifts" on public.car_gifts;
create policy "public sees released car gifts"
  on public.car_gifts for select
  using (
    available_on <= (timezone('Asia/Kuala_Lumpur', now()))::date
    or (auth.jwt() ->> 'email') = 'OWNER_EMAIL'
  );

drop policy if exists "owner manages car gifts" on public.car_gifts;
create policy "owner manages car gifts"
  on public.car_gifts for all to authenticated
  using ((auth.jwt() ->> 'email') = 'OWNER_EMAIL')
  with check ((auth.jwt() ->> 'email') = 'OWNER_EMAIL');

drop function if exists public.check_birthday_answer(integer, text);

insert into public.car_gifts (car_number, available_on)
values
  (1, '2027-01-01'), (2, '2027-01-02'), (3, '2027-01-03'),
  (4, '2027-01-04'), (5, '2027-01-04'),
  (6, '2027-01-05'), (7, '2027-01-05'),
  (8, '2027-01-06'), (9, '2027-01-06'),
  (10, '2027-01-07'), (11, '2027-01-07')
on conflict (car_number) do nothing;
