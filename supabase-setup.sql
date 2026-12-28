-- Replace OWNER_EMAIL below with the email used for your Supabase Auth account.
-- Run this whole script in the Supabase SQL Editor.

create table if not exists public.day_content (
  day_number integer primary key check (day_number between 1 and 7),
  available_on date not null,
  quote text not null default '',
  letter text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists public.birthday_questions (
  question_number integer primary key check (question_number between 1 and 3),
  available_on date not null,
  prompt text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists public.birthday_answer_keys (
  question_number integer primary key references public.birthday_questions(question_number) on delete cascade,
  accepted_answers text[] not null default '{}',
  updated_at timestamptz not null default now()
);

alter table public.day_content enable row level security;
alter table public.birthday_questions enable row level security;
alter table public.birthday_answer_keys enable row level security;

grant select, insert, update, delete on public.day_content to anon, authenticated;
grant select, insert, update, delete on public.birthday_questions to anon, authenticated;
grant select, insert, update, delete on public.birthday_answer_keys to anon, authenticated;

drop policy if exists "public sees only released notes" on public.day_content;
create policy "public sees only released notes"
  on public.day_content for select
  using (
    available_on <= (timezone('Asia/Kuala_Lumpur', now()))::date
    or (auth.jwt() ->> 'email') = 'OWNER_EMAIL'
  );
drop policy if exists "owner manages daily notes" on public.day_content;
create policy "owner manages daily notes"
  on public.day_content for all to authenticated
  using ((auth.jwt() ->> 'email') = 'OWNER_EMAIL')
  with check ((auth.jwt() ->> 'email') = 'OWNER_EMAIL');

drop policy if exists "public sees questions on birthday" on public.birthday_questions;
create policy "public sees questions on birthday"
  on public.birthday_questions for select
  using (
    available_on <= (timezone('Asia/Kuala_Lumpur', now()))::date
    or (auth.jwt() ->> 'email') = 'OWNER_EMAIL'
  );
drop policy if exists "owner manages questions" on public.birthday_questions;
create policy "owner manages questions"
  on public.birthday_questions for all to authenticated
  using ((auth.jwt() ->> 'email') = 'OWNER_EMAIL')
  with check ((auth.jwt() ->> 'email') = 'OWNER_EMAIL');

drop policy if exists "only owner can read answer keys" on public.birthday_answer_keys;
create policy "only owner can read answer keys"
  on public.birthday_answer_keys for all to authenticated
  using ((auth.jwt() ->> 'email') = 'OWNER_EMAIL')
  with check ((auth.jwt() ->> 'email') = 'OWNER_EMAIL');

insert into public.day_content (day_number, available_on) values
  (1, '2027-01-01'), (2, '2027-01-02'), (3, '2027-01-03'),
  (4, '2027-01-04'), (5, '2027-01-05'), (6, '2027-01-06'),
  (7, '2027-01-07')
on conflict (day_number) do nothing;

insert into public.birthday_questions (question_number, available_on) values
  (1, '2027-01-07'), (2, '2027-01-07'), (3, '2027-01-07')
on conflict (question_number) do nothing;

insert into public.birthday_answer_keys (question_number) values (1), (2), (3)
on conflict (question_number) do nothing;

create or replace function public.check_birthday_answer(question_no_input integer, submitted_answer text)
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.birthday_questions q
    join public.birthday_answer_keys a using (question_number)
    cross join lateral unnest(a.accepted_answers) as accepted(answer)
    where q.question_number = question_no_input
      and q.available_on <= (timezone('Asia/Kuala_Lumpur', now()))::date
      and lower(regexp_replace(trim(accepted.answer), '\s+', '', 'g')) =
          lower(regexp_replace(trim(coalesce(submitted_answer, '')), '\s+', '', 'g'))
  );
$$;

revoke all on function public.check_birthday_answer(integer, text) from public;
grant execute on function public.check_birthday_answer(integer, text) to anon, authenticated;
