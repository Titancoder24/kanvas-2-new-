export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type PlanType = "free" | "pro" | "team" | "enterprise";
export type OrgRole = "owner" | "admin" | "editor" | "viewer";
export type ProjectRole = "admin" | "editor" | "viewer";
export type AgentType = "human" | string;

export interface Database {
  public: {
    Tables: {
      organizations: {
        Row: {
          id: string;
          slug: string;
          name: string;
          owner_id: string;
          plan: PlanType;
          stripe_customer_id: string | null;
          stripe_subscription_id: string | null;
          sso_domain: string | null;
          max_members: number;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          slug: string;
          name: string;
          owner_id: string;
          plan?: PlanType;
          stripe_customer_id?: string | null;
          stripe_subscription_id?: string | null;
          sso_domain?: string | null;
          max_members?: number;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          slug?: string;
          name?: string;
          owner_id?: string;
          plan?: PlanType;
          stripe_customer_id?: string | null;
          stripe_subscription_id?: string | null;
          sso_domain?: string | null;
          max_members?: number;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      organization_members: {
        Row: {
          organization_id: string;
          user_id: string;
          role: OrgRole;
          invited_by: string | null;
          joined_at: string;
        };
        Insert: {
          organization_id: string;
          user_id: string;
          role?: OrgRole;
          invited_by?: string | null;
          joined_at?: string;
        };
        Update: {
          organization_id?: string;
          user_id?: string;
          role?: OrgRole;
          invited_by?: string | null;
          joined_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "organization_members_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      organization_invitations: {
        Row: {
          id: string;
          organization_id: string;
          email: string;
          role: string;
          token: string;
          invited_by: string;
          expires_at: string;
          accepted_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          email: string;
          role?: string;
          token?: string;
          invited_by: string;
          expires_at?: string;
          accepted_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          email?: string;
          role?: string;
          token?: string;
          invited_by?: string;
          expires_at?: string;
          accepted_at?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "organization_invitations_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          id: string;
          username: string | null;
          display_name: string;
          avatar_url: string | null;
          mcp_api_key_hash: string;
          mcp_api_key_prefix: string;
          onboarding_complete: boolean;
          plan: PlanType;
          stripe_customer_id: string | null;
          data_region: string;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id: string;
          username?: string | null;
          display_name?: string;
          avatar_url?: string | null;
          mcp_api_key_hash: string;
          mcp_api_key_prefix: string;
          onboarding_complete?: boolean;
          plan?: PlanType;
          stripe_customer_id?: string | null;
          data_region?: string;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          username?: string | null;
          display_name?: string;
          avatar_url?: string | null;
          mcp_api_key_hash?: string;
          mcp_api_key_prefix?: string;
          onboarding_complete?: boolean;
          plan?: PlanType;
          stripe_customer_id?: string | null;
          data_region?: string;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      projects: {
        Row: {
          id: string;
          owner_id: string;
          organization_id: string | null;
          name: string;
          description: string | null;
          repo_url: string | null;
          is_public: boolean;
          commit_count: number;
          storage_bytes_used: number;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          owner_id: string;
          organization_id?: string | null;
          name: string;
          description?: string | null;
          repo_url?: string | null;
          is_public?: boolean;
          commit_count?: number;
          storage_bytes_used?: number;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          owner_id?: string;
          organization_id?: string | null;
          name?: string;
          description?: string | null;
          repo_url?: string | null;
          is_public?: boolean;
          commit_count?: number;
          storage_bytes_used?: number;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "projects_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "projects_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      project_members: {
        Row: {
          project_id: string;
          user_id: string;
          role: ProjectRole;
          invited_by: string | null;
          joined_at: string;
        };
        Insert: {
          project_id: string;
          user_id: string;
          role?: ProjectRole;
          invited_by?: string | null;
          joined_at?: string;
        };
        Update: {
          project_id?: string;
          user_id?: string;
          role?: ProjectRole;
          invited_by?: string | null;
          joined_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "project_members_project_id_fkey";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "project_members_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "project_members_invited_by_fkey";
            columns: ["invited_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      commits: {
        Row: {
          id: string;
          project_id: string;
          parent_id: string | null;
          created_by: string | null;
          agent: string;
          agent_model: string | null;
          branch: string;
          message: string;
          description: string | null;
          html_preview_path: string | null;
          html_preview_size_bytes: number | null;
          files_changed: string[];
          lines_added: number;
          lines_removed: number;
          is_merge: boolean;
          merge_from_branch: string | null;
          canvas_x: number;
          canvas_y: number;
          metadata: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          project_id: string;
          parent_id?: string | null;
          created_by?: string | null;
          agent?: string;
          agent_model?: string | null;
          branch?: string;
          message: string;
          description?: string | null;
          html_preview_path?: string | null;
          html_preview_size_bytes?: number | null;
          files_changed?: string[];
          lines_added?: number;
          lines_removed?: number;
          is_merge?: boolean;
          merge_from_branch?: string | null;
          canvas_x?: number;
          canvas_y?: number;
          metadata?: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          project_id?: string;
          parent_id?: string | null;
          created_by?: string | null;
          agent?: string;
          agent_model?: string | null;
          branch?: string;
          message?: string;
          description?: string | null;
          html_preview_path?: string | null;
          html_preview_size_bytes?: number | null;
          files_changed?: string[];
          lines_added?: number;
          lines_removed?: number;
          is_merge?: boolean;
          merge_from_branch?: string | null;
          canvas_x?: number;
          canvas_y?: number;
          metadata?: Json;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "commits_project_id_fkey";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "commits_parent_id_fkey";
            columns: ["parent_id"];
            isOneToOne: false;
            referencedRelation: "commits";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "commits_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      comments: {
        Row: {
          id: string;
          commit_id: string;
          user_id: string | null;
          body: string;
          is_ai_generated: boolean;
          edited_at: string | null;
          created_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          commit_id: string;
          user_id?: string | null;
          body: string;
          is_ai_generated?: boolean;
          edited_at?: string | null;
          created_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          commit_id?: string;
          user_id?: string | null;
          body?: string;
          is_ai_generated?: boolean;
          edited_at?: string | null;
          created_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "comments_commit_id_fkey";
            columns: ["commit_id"];
            isOneToOne: false;
            referencedRelation: "commits";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "comments_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      audit_logs: {
        Row: {
          id: string;
          user_id: string | null;
          organization_id: string | null;
          action: string;
          resource_type: string;
          resource_id: string | null;
          ip_address: string | null;
          user_agent: string | null;
          metadata: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          organization_id?: string | null;
          action: string;
          resource_type: string;
          resource_id?: string | null;
          ip_address?: string | null;
          user_agent?: string | null;
          metadata?: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          organization_id?: string | null;
          action?: string;
          resource_type?: string;
          resource_id?: string | null;
          ip_address?: string | null;
          user_agent?: string | null;
          metadata?: Json;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "audit_logs_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      feature_flags: {
        Row: {
          id: string;
          name: string;
          description: string | null;
          enabled_for_all: boolean;
          enabled_user_ids: string[];
          enabled_org_ids: string[];
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          description?: string | null;
          enabled_for_all?: boolean;
          enabled_user_ids?: string[];
          enabled_org_ids?: string[];
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          description?: string | null;
          enabled_for_all?: boolean;
          enabled_user_ids?: string[];
          enabled_org_ids?: string[];
          created_at?: string;
        };
        Relationships: [];
      };
      deleted_accounts: {
        Row: {
          id: string;
          email_hash: string;
          deleted_at: string;
          data_deleted_at: string | null;
        };
        Insert: {
          id: string;
          email_hash: string;
          deleted_at?: string;
          data_deleted_at?: string | null;
        };
        Update: {
          id?: string;
          email_hash?: string;
          deleted_at?: string;
          data_deleted_at?: string | null;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
}

// Convenience type aliases
type PublicSchema = Database["public"];
type Tables<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T];

export type Organization = Tables<"organizations">["Row"];
export type OrganizationInsert = Tables<"organizations">["Insert"];
export type OrganizationUpdate = Tables<"organizations">["Update"];

export type OrganizationMember = Tables<"organization_members">["Row"];
export type OrganizationMemberInsert = Tables<"organization_members">["Insert"];
export type OrganizationMemberUpdate = Tables<"organization_members">["Update"];

export type OrganizationInvitation = Tables<"organization_invitations">["Row"];
export type OrganizationInvitationInsert = Tables<"organization_invitations">["Insert"];
export type OrganizationInvitationUpdate = Tables<"organization_invitations">["Update"];

export type Profile = Tables<"profiles">["Row"];
export type ProfileInsert = Tables<"profiles">["Insert"];
export type ProfileUpdate = Tables<"profiles">["Update"];

export type Project = Tables<"projects">["Row"];
export type ProjectInsert = Tables<"projects">["Insert"];
export type ProjectUpdate = Tables<"projects">["Update"];

export type ProjectMember = Tables<"project_members">["Row"];
export type ProjectMemberInsert = Tables<"project_members">["Insert"];
export type ProjectMemberUpdate = Tables<"project_members">["Update"];

export type Commit = Tables<"commits">["Row"];
export type CommitInsert = Tables<"commits">["Insert"];
export type CommitUpdate = Tables<"commits">["Update"];

export type Comment = Tables<"comments">["Row"];
export type CommentInsert = Tables<"comments">["Insert"];
export type CommentUpdate = Tables<"comments">["Update"];

export type AuditLog = Tables<"audit_logs">["Row"];
export type AuditLogInsert = Tables<"audit_logs">["Insert"];
export type AuditLogUpdate = Tables<"audit_logs">["Update"];

export type FeatureFlag = Tables<"feature_flags">["Row"];
export type FeatureFlagInsert = Tables<"feature_flags">["Insert"];
export type FeatureFlagUpdate = Tables<"feature_flags">["Update"];

export type DeletedAccount = Tables<"deleted_accounts">["Row"];
export type DeletedAccountInsert = Tables<"deleted_accounts">["Insert"];
export type DeletedAccountUpdate = Tables<"deleted_accounts">["Update"];
