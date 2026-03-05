export type PlanTier = 'free' | 'pro' | 'team' | 'enterprise';

export interface User {
  id: string;
  email: string;
  name: string;
  password_hash: string;
  plan_tier: PlanTier;
  retrieval_count: number;
  retrieval_limit: number;
  billing_cycle_start: string;
  role: 'user' | 'admin';
  is_active: number;
  created_at: string;
  updated_at: string;
}

export interface ApiKey {
  id: string;
  user_id: string;
  key_prefix: string;
  key_hash: string;
  name: string;
  last_used_at: string | null;
  is_active: number;
  created_at: string;
}

export interface Team {
  id: string;
  name: string;
  owner_id: string;
  created_at: string;
}

export interface TeamMember {
  id: string;
  team_id: string;
  user_id: string;
  role: 'owner' | 'admin' | 'member';
  created_at: string;
}

export interface Subscription {
  id: string;
  user_id: string;
  stripe_subscription_id: string;
  stripe_customer_id: string;
  plan: PlanTier;
  status: 'active' | 'canceled' | 'past_due' | 'trialing';
  current_period_start: string;
  current_period_end: string;
  created_at: string;
}

export interface Webhook {
  id: string;
  user_id: string;
  url: string;
  events: string; // comma-separated: "create,delete,update"
  secret: string;
  is_active: number;
  created_at: string;
}

export const PLAN_LIMITS: Record<PlanTier, { retrievals: number; projects: number }> = {
  free: { retrievals: 100, projects: 1 },
  pro: { retrievals: 5000, projects: -1 }, // -1 = unlimited
  team: { retrievals: 20000, projects: -1 },
  enterprise: { retrievals: -1, projects: -1 },
};

export interface RegisterInput {
  email: string;
  password: string;
  name: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface CreateApiKeyInput {
  user_id: string;
  name: string;
}

export interface CreateTeamInput {
  name: string;
  owner_id: string;
}

export interface AddTeamMemberInput {
  team_id: string;
  user_id: string;
  role?: 'admin' | 'member';
}

export interface CreateWebhookInput {
  user_id: string;
  url: string;
  events: string;
}
