-- Empty PostgreSQL 17 test database only. No privileges or historical data from production.
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create table public.attendance(id uuid primary key default gen_random_uuid(),
 created_at timestamptz not null default timezone('utc',now()),day text not null,
 subject text not null,student text not null,time text);
create table public.homework(id text primary key,subject text,text text,deadline text,urgent boolean default false);
create table public.materials(id text primary key,subject text,category text,caption text,url text,kind text,created_at timestamptz default now());
create table public.schedule(id text primary key,date text,time_start text,time_end text,subject text,type text,teacher text,room text,note text,w text default 'both');
create table public.subjects(id text primary key,name text,color text,auto text,teacher text,lessons text,exam text,cheat text,sc text);
-- Test substitutes. No scheduler, network or actual deliveries.
create schema net;
create schema extensions;
create table net.http_request_queue(id bigint);
create table net._http_response(id bigint,status_code int,content text, error_msg text,timed_out boolean);
create function net.http_post(url text,body jsonb,timeout_milliseconds int) returns bigint language sql as $$select 1::bigint$$;
create schema cron;
create function cron.schedule(text,text,text) returns bigint language sql as $$select 1::bigint$$;
