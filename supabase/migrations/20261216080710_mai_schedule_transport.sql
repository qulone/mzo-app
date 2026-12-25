-- Outbound requests for the public timetable. No access to the request queue for web clients.
create extension if not exists pg_net with schema extensions;
revoke usage on schema net from public, anon, authenticated;
revoke all on net.http_request_queue, net._http_response from public, anon, authenticated;
