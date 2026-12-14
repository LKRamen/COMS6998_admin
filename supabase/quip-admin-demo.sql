-- Already applied as isolated_quip_admin_demo. Do not rerun on an existing project.
-- Isolated sample activity for the Quip Control overview only.
create table private.quip_demo_posts (
  id integer primary key,
  creator integer not null check (creator between 1 and 32),
  style text not null,
  caption text not null check (length(btrim(caption)) between 1 and 240),
  day integer not null check (day between 1 and 14),
  published boolean not null,
  revision integer not null default 1
);
create table private.quip_demo_votes (
  post integer references private.quip_demo_posts(id),
  voter integer not null check (voter between 1 and 32),
  day integer not null check (day between 1 and 14),
  positive boolean not null,
  primary key(post,voter)
);
alter table private.quip_demo_posts enable row level security;
alter table private.quip_demo_votes enable row level security;

insert into private.quip_demo_posts(id,creator,style,caption,day,published)
select i,1+(i-1)%32,
(array['College life','Dry sarcasm','Relatable','Absurdist','Brainrot'])[1+(i-1)%5],
(array['Finals week','Group project','Morning lecture','Library shift','Office hours','Dorm laundry','Midnight snack','Campus commute','Study break','Lab report'])[1+(i-1)%10]
||' · '||
(array['My coffee has a backup coffee.','The spreadsheet is carrying the team.','My calendar just requested a transfer.','I brought three pens and zero plans.','A reminder that I ignored my reminder.','Somehow this became a group assignment.','My last brain cell is on the waitlist.','My laptop fan is giving a standing ovation.','I scheduled a nap and overslept the meeting.'])[1+(i-1)/10],
1+((i*11+i/4)%14),i<=64
from generate_series(1,86) i;

-- 55 reacted posts, 17 with seven votes and the rest with six.
with reactions as (
  select p.id,p.creator,p.day,n,row_number() over(order by p.id,n) as seq
  from private.quip_demo_posts p
  cross join lateral generate_series(1,case when p.id<=17 then 7 else 6 end) n
  where p.id<=55
)
insert into private.quip_demo_votes(post,voter,day,positive)
select id,1+((creator-1+n)%32),least(14,day+(n%3)),(seq*41)%347<271
from reactions;

create function public.quip_admin_demo(p_id integer default null, p_revision integer default null,
  p_caption text default null, p_publish boolean default false)
returns jsonb language plpgsql security definer set search_path='' as $$
begin
  perform private.require_superadmin();
  if p_id is not null then
    update private.quip_demo_posts set caption=btrim(p_caption),published=p_publish,revision=revision+1
    where id=p_id and revision=p_revision and not published;
    if not found then raise exception 'Sample draft changed. Refresh before editing.'; end if;
  end if;
  return jsonb_build_object(
    'posts',(select jsonb_agg(to_jsonb(p) order by p.id) from private.quip_demo_posts p),
    'votes',(select jsonb_agg(to_jsonb(v) order by v.post,v.voter) from private.quip_demo_votes v)
  );
end $$;
revoke all on function public.quip_admin_demo(integer,integer,text,boolean) from public, anon;
grant execute on function public.quip_admin_demo(integer,integer,text,boolean) to authenticated;
