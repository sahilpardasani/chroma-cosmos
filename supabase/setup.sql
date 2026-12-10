-- Run once in the Supabase SQL Editor. Enable Anonymous Sign-Ins first.
create table if not exists public.chroma_rooms (
 id uuid primary key default gen_random_uuid(),
 code text unique not null default upper(substr(replace(gen_random_uuid()::text,'-',''),1,8)),
 host_id uuid not null references auth.users(id),
 merge_started_at timestamptz,
 created_at timestamptz not null default now()
);
create table if not exists public.chroma_members (
 room_id uuid references public.chroma_rooms(id) on delete cascade,
 user_id uuid references auth.users(id) on delete cascade,
 galaxy jsonb not null check (octet_length(galaxy::text)<4096),
 updated_at timestamptz not null default now(),
 primary key(room_id,user_id)
);
create table if not exists public.chroma_artworks (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id),
 title text not null check(length(title) between 1 and 80),
 galaxies jsonb not null check(jsonb_typeof(galaxies)='array' and jsonb_array_length(galaxies) between 1 and 100 and octet_length(galaxies::text)<409600),
 merged boolean not null default false,
 created_at timestamptz not null default now()
);
create or replace function public.chroma_is_member(p_room uuid) returns boolean language sql stable security definer set search_path=public as $$
 select exists(select 1 from chroma_members where room_id=p_room and user_id=auth.uid());
$$;
alter table public.chroma_rooms enable row level security;
alter table public.chroma_members enable row level security;
alter table public.chroma_artworks enable row level security;
drop policy if exists room_read on public.chroma_rooms;
create policy room_read on public.chroma_rooms for select to authenticated using(public.chroma_is_member(id));
drop policy if exists member_read on public.chroma_members;
create policy member_read on public.chroma_members for select to authenticated using(public.chroma_is_member(room_id));
drop policy if exists member_update on public.chroma_members;
create policy member_update on public.chroma_members for update to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
drop policy if exists art_read on public.chroma_artworks;
create policy art_read on public.chroma_artworks for select to authenticated using(true);
drop policy if exists art_insert on public.chroma_artworks;
create policy art_insert on public.chroma_artworks for insert to authenticated with check(owner_id=auth.uid());
revoke all on public.chroma_rooms,public.chroma_members,public.chroma_artworks from anon,authenticated;
grant select on public.chroma_rooms,public.chroma_members,public.chroma_artworks to authenticated;
grant update(galaxy,updated_at) on public.chroma_members to authenticated;
grant insert on public.chroma_artworks to authenticated;

create or replace function public.chroma_enter_room(p_code text,p_galaxy jsonb) returns public.chroma_rooms language plpgsql security definer set search_path=public as $$
declare r chroma_rooms; n integer;
begin
 if auth.uid() is null then raise exception 'Please sign in anonymously first'; end if;
 if octet_length(p_galaxy::text)>4096 then raise exception 'Galaxy too large'; end if;
 if p_code is null then
  if (select count(*) from chroma_rooms where host_id=auth.uid() and created_at>now()-interval '1 hour')>=10 then raise exception 'Room limit reached. Reuse an existing room or try later.'; end if;
  insert into chroma_rooms(host_id) values(auth.uid()) returning * into r;
 else
  select * into r from chroma_rooms where code=upper(trim(p_code)) for update;
  if not found then raise exception 'Room not found. Check the eight-character code.'; end if;
 end if;
 delete from chroma_members where room_id=r.id and updated_at<now()-interval '90 seconds';
 select count(*) into n from chroma_members where room_id=r.id;
 if n>=100 and not exists(select 1 from chroma_members where room_id=r.id and user_id=auth.uid()) then raise exception 'This universe has 100 creators. Join another room.'; end if;
 if not exists(select 1 from chroma_members where room_id=r.id and user_id=r.host_id) then
  update chroma_rooms set host_id=auth.uid() where id=r.id returning * into r;
 end if;
 insert into chroma_members(room_id,user_id,galaxy) values(r.id,auth.uid(),p_galaxy||jsonb_build_object('id',auth.uid())) on conflict(room_id,user_id) do update set updated_at=now();
 return r;
end;$$;
create or replace function public.chroma_merge(p_room uuid,p_reset boolean default false) returns public.chroma_rooms language plpgsql security definer set search_path=public as $$
declare r chroma_rooms;
begin
 select * into r from chroma_rooms where id=p_room for update;
 if r.host_id is distinct from auth.uid() then raise exception 'Only the room host can start or reset a merge'; end if;
 if not p_reset and r.merge_started_at>now()-interval '14 seconds' then raise exception 'A merge is already in progress'; end if;
 update chroma_rooms set merge_started_at=case when p_reset then null else now()+interval '1 second' end where id=p_room returning * into r;
 return r;
end;$$;
create or replace function public.chroma_leave_room(p_room uuid) returns void language plpgsql security definer set search_path=public as $$
begin
 perform 1 from chroma_rooms where id=p_room for update;
 delete from chroma_members where room_id=p_room and user_id=auth.uid();
 update chroma_rooms set host_id=coalesce((select user_id from chroma_members where room_id=p_room order by updated_at desc limit 1),host_id) where id=p_room and host_id=auth.uid();
end;$$;
revoke all on function public.chroma_enter_room(text,jsonb),public.chroma_merge(uuid,boolean),public.chroma_leave_room(uuid),public.chroma_is_member(uuid) from public;
grant execute on function public.chroma_enter_room(text,jsonb),public.chroma_merge(uuid,boolean),public.chroma_leave_room(uuid),public.chroma_is_member(uuid) to authenticated;

-- Each creator can broadcast only on their own stream. Room members may read it.
create or replace function public.chroma_topic_allowed(topic text,writing boolean) returns boolean language plpgsql stable security definer set search_path=public as $$
declare parts text[];
begin
 parts=string_to_array(topic,':');
 if array_length(parts,1)<>3 or parts[1]<>'chroma' then return false; end if;
 return public.chroma_is_member(parts[2]::uuid) and (not writing or parts[3]=auth.uid()::text);
exception when invalid_text_representation then return false;
end;$$;
revoke all on function public.chroma_topic_allowed(text,boolean) from public;
grant execute on function public.chroma_topic_allowed(text,boolean) to authenticated;
drop policy if exists chroma_realtime_read on realtime.messages;
create policy chroma_realtime_read on realtime.messages for select to authenticated using(public.chroma_topic_allowed(realtime.topic(),false));
drop policy if exists chroma_realtime_write on realtime.messages;
create policy chroma_realtime_write on realtime.messages for insert to authenticated with check(public.chroma_topic_allowed(realtime.topic(),true));
do $$ begin
 if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and tablename='chroma_rooms' and schemaname='public') then
  alter publication supabase_realtime add table public.chroma_rooms;
 end if;
end $$;
