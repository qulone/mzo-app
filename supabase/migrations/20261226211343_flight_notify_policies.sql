-- Fold the new suspension rules into one read and one update path.
-- A client may still create a subscription only for its own linked profile.
create policy subscribe_self on flight.bot_preferences for insert to flight_runtime
  with check (group_id=(select flight.gid()) and member_id=(select flight.mid()));
alter policy suspended_read on flight.bot_preferences using(
  group_id=(select flight.gid()) and (member_id=(select flight.mid()) or
   ((select flight.staff()) and exists(select from flight.members m
     where m.id=member_id and m.group_id=bot_preferences.group_id and m.status<>'active'))));
alter policy suspended_pause on flight.bot_preferences using(
  group_id=(select flight.gid()) and (member_id=(select flight.mid()) or
   ((select flight.staff()) and exists(select from flight.members m
     where m.id=member_id and m.group_id=bot_preferences.group_id and m.status<>'active'))))
  with check (group_id=(select flight.gid()) and (member_id=(select flight.mid()) or
   (not enabled and (select flight.staff()) and exists(select from flight.members m
     where m.id=member_id and m.group_id=bot_preferences.group_id and m.status<>'active'))));
alter policy suspended_read on flight.bot_preferences rename to read_subscription;
alter policy suspended_pause on flight.bot_preferences rename to update_subscription;
drop policy my_alerts on flight.bot_preferences;
