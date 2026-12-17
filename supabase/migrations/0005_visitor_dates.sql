alter table public.applications
  add column arrive_on date,
  add column leave_on date,
  add constraint applications_dates_in_order check (leave_on > arrive_on);
comment on column public.applications.arrive_on is 'Visiting umpires only: the day they get to Cincinnati. They can change it any time.';
comment on column public.applications.leave_on is 'Visiting umpires only: the day they leave Cincinnati.';
