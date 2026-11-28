CREATE TABLE public.repository_inspections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL CHECK (length(full_name) BETWEEN 3 AND 150),
  html_url text NOT NULL CHECK (html_url ~ '^https://github.com/[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$'),
  is_private boolean NOT NULL,
  branch text NOT NULL CHECK (length(branch) <= 255),
  commit_sha text NOT NULL CHECK (commit_sha ~ '^[0-9a-f]{40}$'),
  report jsonb NOT NULL CHECK (octet_length(report::text) <= 65536),
  inspected_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, full_name)
);
ALTER TABLE public.repository_inspections ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.repository_inspections FROM anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.repository_inspections TO authenticated;
GRANT UPDATE (html_url, is_private, branch, commit_sha, report, inspected_at) ON public.repository_inspections TO authenticated;
CREATE POLICY own_inspections_read ON public.repository_inspections FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY own_inspections_insert ON public.repository_inspections FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY own_inspections_update ON public.repository_inspections FOR UPDATE TO authenticated USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY own_inspections_delete ON public.repository_inspections FOR DELETE TO authenticated USING (user_id = (SELECT auth.uid()));
