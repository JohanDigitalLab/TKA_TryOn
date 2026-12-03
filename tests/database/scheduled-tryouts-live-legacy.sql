-- Independent fixture transcribed from the user-confirmed live catalog.
-- Ordinary nonpartitioned tables; no inheritance, triggers, identity or generated columns.
CREATE TABLE public.tryouts (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tryout_code varchar(50) NOT NULL,
  label varchar(255) NOT NULL,
  description text,
  start_at timestamp with time zone NOT NULL,
  deadline_at timestamp with time zone NOT NULL,
  school_uid uuid NOT NULL,
  tka_code1 varchar(50) NOT NULL,
  tka_code2 varchar(50),
  tka_code3 varchar(50),
  tka_code4 varchar(50),
  tka_code5 varchar(50),
  PRIMARY KEY (id),
  UNIQUE (tryout_code)
);
CREATE TABLE public.scheduled_tryout_users (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  scheduled_tryouts uuid NOT NULL,
  user_id uuid NOT NULL,
  PRIMARY KEY (id)
);
