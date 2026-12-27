-- Simulate the private bootstrap step before cutover in an isolated test database.
insert into flight.telegram_config(bot_id) values (9000000000000098);
with fixture as (
 insert into flight.members(name,group_id,role,telegram_id,status)
 select 'Fixture Owner',id,'admin',9000000000000099,'active' from flight.groups returning id
)
insert into flight.profile(member_id) select id from fixture;
