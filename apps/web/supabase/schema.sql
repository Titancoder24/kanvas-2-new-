-- Extensions
create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

-- Organizations
create table if not exists organizations (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  owner_id uuid not null,
  plan text not null default 'free'
    check (plan in ('free', 'pro', 'team', 'enterprise')),
  stripe_customer_id text unique,
  stripe_subscription_id text unique,
  sso_domain text,
  max_members integer not null default 5,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- Organization members
create table if not exists organization_members (
  organization_id uuid references organizations(id) on delete cascade not null,
  user_id uuid not null,
  role text not null default 'viewer'
    check (role in ('owner', 'admin', 'editor', 'viewer')),
  invited_by uuid,
  joined_at timestamptz not null default now(),
  primary key (organization_id, user_id)
);

-- Organization invitations
create table if not exists organization_invitations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references organizations(id) on delete cascade not null,
  email text not null,
  role text not null default 'viewer',
  token text unique not null default encode(gen_random_bytes(32), 'hex'),
  invited_by uuid not null,
  expires_at timestamptz not null default (now() + interval '7 days'),
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);

-- Profiles
create table if not exists profiles (
  id uuid references auth.users on delete cascade primary key,
  username text unique,
  display_name text not null default '',
  avatar_url text,
  mcp_api_key_hash text unique not null,
  mcp_api_key_prefix text not null,
  onboarding_complete boolean not null default false,
  plan text not null default 'free'
    check (plan in ('free', 'pro', 'team', 'enterprise')),
  stripe_customer_id text unique,
  data_region text not null default 'us-east-1',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- Projects
create table if not exists projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references profiles(id) on delete cascade not null,
  organization_id uuid references organizations(id) on delete cascade,
  name text not null,
  description text,
  repo_url text,
  is_public boolean not null default false,
  commit_count integer not null default 0,
  storage_bytes_used bigint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- Project members
create table if not exists project_members (
  project_id uuid references projects(id) on delete cascade not null,
  user_id uuid references profiles(id) on delete cascade not null,
  role text not null default 'viewer'
    check (role in ('admin', 'editor', 'viewer')),
  invited_by uuid references profiles(id),
  joined_at timestamptz not null default now(),
  primary key (project_id, user_id)
);

-- Commits
create table if not exists commits (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references projects(id) on delete cascade not null,
  parent_id uuid references commits(id),
  created_by uuid references profiles(id),
  agent text not null default 'human',
  agent_model text,
  branch text not null default 'main',
  message text not null,
  description text,
  html_preview_path text,
  html_preview_size_bytes integer,
  files_changed text[] not null default '{}',
  lines_added integer not null default 0,
  lines_removed integer not null default 0,
  is_merge boolean not null default false,
  merge_from_branch text,
  canvas_x float not null default 0,
  canvas_y float not null default 0,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);

-- Comments
create table if not exists comments (
  id uuid primary key default gen_random_uuid(),
  commit_id uuid references commits(id) on delete cascade not null,
  user_id uuid references profiles(id) on delete set null,
  body text not null,
  is_ai_generated boolean not null default false,
  edited_at timestamptz,
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- Audit logs
create table if not exists audit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,
  organization_id uuid references organizations(id),
  action text not null,
  resource_type text not null,
  resource_id uuid,
  ip_address inet,
  user_agent text,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);

-- Feature flags
create table if not exists feature_flags (
  id uuid primary key default gen_random_uuid(),
  name text unique not null,
  description text,
  enabled_for_all boolean not null default false,
  enabled_user_ids uuid[] not null default '{}',
  enabled_org_ids uuid[] not null default '{}',
  created_at timestamptz not null default now()
);

-- Deleted accounts (GDPR)
create table if not exists deleted_accounts (
  id uuid primary key,
  email_hash text not null,
  deleted_at timestamptz not null default now(),
  data_deleted_at timestamptz
);

-- All critical indexes
create index if not exists idx_profiles_mcp_key on profiles(mcp_api_key_hash);
create index if not exists idx_projects_owner on projects(owner_id) where deleted_at is null;
create index if not exists idx_projects_org on projects(organization_id) where deleted_at is null;
create index if not exists idx_project_members_user on project_members(user_id);
create index if not exists idx_project_members_project on project_members(project_id);
create index if not exists idx_org_members_user on organization_members(user_id);
create index if not exists idx_org_members_org on organization_members(organization_id);
create index if not exists idx_commits_project_time on commits(project_id, created_at desc);
create index if not exists idx_commits_branch on commits(project_id, branch);
create index if not exists idx_commits_parent on commits(parent_id);
create index if not exists idx_comments_commit on comments(commit_id) where deleted_at is null;
create index if not exists idx_audit_user_time on audit_logs(user_id, created_at desc);
create index if not exists idx_audit_org_time on audit_logs(organization_id, created_at desc);
create index if not exists idx_org_invitations_token on organization_invitations(token);

-- RLS
alter table profiles enable row level security;
alter table organizations enable row level security;
alter table organization_members enable row level security;
alter table projects enable row level security;
alter table project_members enable row level security;
alter table commits enable row level security;
alter table comments enable row level security;
alter table audit_logs enable row level security;

-- RLS Policies
create policy "profiles_own" on profiles for all using (auth.uid() = id);

create policy "orgs_member_read" on organizations for select using (
  owner_id = auth.uid() or exists (
    select 1 from organization_members where organization_id = organizations.id and user_id = auth.uid()
  )
);

create policy "orgs_owner_write" on organizations for all using (owner_id = auth.uid());

create policy "org_members_read" on organization_members for select using (
  exists (select 1 from organization_members om where om.organization_id = organization_members.organization_id and om.user_id = auth.uid())
);

create policy "org_members_admin_write" on organization_members for all using (
  exists (select 1 from organization_members om where om.organization_id = organization_members.organization_id and om.user_id = auth.uid() and om.role in ('owner', 'admin'))
);

create policy "projects_read" on projects for select using (
  owner_id = auth.uid() or is_public = true or
  exists (select 1 from project_members where project_id = projects.id and user_id = auth.uid()) or
  (organization_id is not null and exists (select 1 from organization_members where organization_id = projects.organization_id and user_id = auth.uid()))
);

create policy "projects_owner_write" on projects for all using (
  owner_id = auth.uid() or
  (organization_id is not null and exists (select 1 from organization_members where organization_id = projects.organization_id and user_id = auth.uid() and role in ('owner', 'admin', 'editor')))
);

create policy "project_members_read" on project_members for select using (
  exists (select 1 from projects where id = project_members.project_id and (owner_id = auth.uid() or exists (select 1 from project_members pm where pm.project_id = project_members.project_id and pm.user_id = auth.uid())))
);

create policy "project_members_admin_write" on project_members for all using (
  exists (select 1 from projects where id = project_members.project_id and owner_id = auth.uid()) or
  exists (select 1 from project_members pm where pm.project_id = project_members.project_id and pm.user_id = auth.uid() and pm.role = 'admin')
);

create policy "commits_read" on commits for select using (
  exists (select 1 from projects where id = commits.project_id and (
    owner_id = auth.uid() or is_public = true or
    exists (select 1 from project_members where project_id = commits.project_id and user_id = auth.uid()) or
    (organization_id is not null and exists (select 1 from organization_members where organization_id = projects.organization_id and user_id = auth.uid()))
  ))
);

create policy "commits_write" on commits for insert with check (
  exists (select 1 from projects where id = commits.project_id and (
    owner_id = auth.uid() or
    exists (select 1 from project_members where project_id = commits.project_id and user_id = auth.uid() and role in ('admin', 'editor')) or
    (organization_id is not null and exists (select 1 from organization_members where organization_id = projects.organization_id and user_id = auth.uid() and role in ('owner', 'admin', 'editor')))
  ))
);

create policy "comments_read" on comments for select using (
  exists (select 1 from commits c join projects p on c.project_id = p.id where c.id = comments.commit_id and (
    p.owner_id = auth.uid() or p.is_public = true or
    exists (select 1 from project_members where project_id = p.id and user_id = auth.uid()) or
    (p.organization_id is not null and exists (select 1 from organization_members where organization_id = p.organization_id and user_id = auth.uid()))
  ))
);

create policy "comments_write" on comments for insert with check (auth.uid() = user_id);

create policy "audit_own" on audit_logs for select using (user_id = auth.uid());

-- Realtime publications
alter publication supabase_realtime add table commits;
alter publication supabase_realtime add table comments;
alter publication supabase_realtime add table project_members;
alter publication supabase_realtime add table organization_members;

-- Trigger to auto-create profile on user signup
create or replace function handle_new_user()
returns trigger as $$
declare
  raw_key text;
  key_hash text;
begin
  raw_key := 'kv_' || encode(gen_random_bytes(24), 'hex');
  key_hash := encode(digest(raw_key, 'sha256'), 'hex');
  insert into public.profiles (id, display_name, mcp_api_key_hash, mcp_api_key_prefix)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    key_hash,
    left(raw_key, 7)
  );
  return new;
end;
$$ language plpgsql security definer;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- Trigger to update commit_count on projects
create or replace function update_project_commit_count()
returns trigger as $$
begin
  if TG_OP = 'INSERT' then
    update projects set commit_count = commit_count + 1, updated_at = now() where id = new.project_id;
  elsif TG_OP = 'DELETE' then
    update projects set commit_count = commit_count - 1, updated_at = now() where id = old.project_id;
  end if;
  return null;
end;
$$ language plpgsql security definer;

create or replace trigger on_commit_change
  after insert or delete on commits
  for each row execute function update_project_commit_count();

-- Trigger for updated_at
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create or replace trigger profiles_updated_at before update on profiles for each row execute function update_updated_at();
create or replace trigger organizations_updated_at before update on organizations for each row execute function update_updated_at();
create or replace trigger projects_updated_at before update on projects for each row execute function update_updated_at();
