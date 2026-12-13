-- Run before deploying the application update; no existing rows are changed.
alter table if exists public.student_class_access_ranges
  add column if not exists end_card_id text;
