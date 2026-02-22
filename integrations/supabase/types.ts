export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      challenges: {
        Row: {
          category: Database["public"]["Enums"]["challenge_category"]
          created_at: string
          creator_id: string
          deadline: string
          description: string
          duration_days: number
          id: string
          is_official: boolean
          karma_reward: number
          proof_note: string | null
          start_count: number
          status: Database["public"]["Enums"]["challenge_status"]
          success_count: number
          title: string
          votes_down: number
          votes_up: number
          voting_ends_at: string
        }
        Insert: {
          category?: Database["public"]["Enums"]["challenge_category"]
          created_at?: string
          creator_id: string
          deadline: string
          description: string
          duration_days: number
          id?: string
          is_official?: boolean
          karma_reward?: number
          proof_note?: string | null
          start_count?: number
          status?: Database["public"]["Enums"]["challenge_status"]
          success_count?: number
          title: string
          votes_down?: number
          votes_up?: number
          voting_ends_at?: string
        }
        Update: {
          category?: Database["public"]["Enums"]["challenge_category"]
          created_at?: string
          creator_id?: string
          deadline?: string
          description?: string
          duration_days?: number
          id?: string
          is_official?: boolean
          karma_reward?: number
          proof_note?: string | null
          start_count?: number
          status?: Database["public"]["Enums"]["challenge_status"]
          success_count?: number
          title?: string
          votes_down?: number
          votes_up?: number
          voting_ends_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "challenges_creator_id_fkey"
            columns: ["creator_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      comments: {
        Row: {
          content: string
          created_at: string
          id: string
          post_id: string
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          post_id: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      follows: {
        Row: {
          created_at: string
          follower_id: string
          following_id: string
          id: string
        }
        Insert: {
          created_at?: string
          follower_id: string
          following_id: string
          id?: string
        }
        Update: {
          created_at?: string
          follower_id?: string
          following_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "follows_follower_id_fkey"
            columns: ["follower_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "follows_following_id_fkey"
            columns: ["following_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      likes: {
        Row: {
          created_at: string
          id: string
          post_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "likes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "likes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          is_read: boolean
          message: string
          notification_type: Database["public"]["Enums"]["notification_type"]
          related_id: string | null
          title: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_read?: boolean
          message: string
          notification_type: Database["public"]["Enums"]["notification_type"]
          related_id?: string | null
          title: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string
          notification_type?: Database["public"]["Enums"]["notification_type"]
          related_id?: string | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      posts: {
        Row: {
          challenge_id: string
          comments_count: number
          content: string | null
          created_at: string
          id: string
          likes_count: number
          media_type: Database["public"]["Enums"]["media_type"]
          media_url: string | null
          post_status: Database["public"]["Enums"]["post_status"]
          post_type: Database["public"]["Enums"]["post_type"]
          thread_id: string | null
          thumbnail_url: string | null
          updated_at: string
          user_id: string
          votes_down: number
          votes_up: number
          voting_deadline: string | null
        }
        Insert: {
          challenge_id: string
          comments_count?: number
          content?: string | null
          created_at?: string
          id?: string
          likes_count?: number
          media_type?: Database["public"]["Enums"]["media_type"]
          media_url?: string | null
          post_status?: Database["public"]["Enums"]["post_status"]
          post_type: Database["public"]["Enums"]["post_type"]
          thread_id?: string | null
          thumbnail_url?: string | null
          updated_at?: string
          user_id: string
          votes_down?: number
          votes_up?: number
          voting_deadline?: string | null
        }
        Update: {
          challenge_id?: string
          comments_count?: number
          content?: string | null
          created_at?: string
          id?: string
          likes_count?: number
          media_type?: Database["public"]["Enums"]["media_type"]
          media_url?: string | null
          post_status?: Database["public"]["Enums"]["post_status"]
          post_type?: Database["public"]["Enums"]["post_type"]
          thread_id?: string | null
          thumbnail_url?: string | null
          updated_at?: string
          user_id?: string
          votes_down?: number
          votes_up?: number
          voting_deadline?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "posts_challenge_id_fkey"
            columns: ["challenge_id"]
            isOneToOne: false
            referencedRelation: "challenges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "threads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          created_at: string
          full_name: string
          id: string
          karma: number
          updated_at: string
          user_id: string
          username: string
          username_changed_at: string | null
        }
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          full_name: string
          id?: string
          karma?: number
          updated_at?: string
          user_id: string
          username: string
          username_changed_at?: string | null
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          full_name?: string
          id?: string
          karma?: number
          updated_at?: string
          user_id?: string
          username?: string
          username_changed_at?: string | null
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          p256dh: string
          user_id: string
        }
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
          user_id?: string
        }
        Relationships: []
      }
      threads: {
        Row: {
          challenge_id: string | null
          commitment_note: string | null
          created_at: string
          ends_at: string | null
          id: string
          status: Database["public"]["Enums"]["thread_status"]
          type: Database["public"]["Enums"]["thread_type"]
          user_id: string
        }
        Insert: {
          challenge_id?: string | null
          commitment_note?: string | null
          created_at?: string
          ends_at?: string | null
          id?: string
          status?: Database["public"]["Enums"]["thread_status"]
          type: Database["public"]["Enums"]["thread_type"]
          user_id: string
        }
        Update: {
          challenge_id?: string | null
          commitment_note?: string | null
          created_at?: string
          ends_at?: string | null
          id?: string
          status?: Database["public"]["Enums"]["thread_status"]
          type?: Database["public"]["Enums"]["thread_type"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "threads_challenge_id_fkey"
            columns: ["challenge_id"]
            isOneToOne: false
            referencedRelation: "challenges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "threads_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_progress: {
        Row: {
          challenge_id: string
          commitment_note: string | null
          completed_at: string | null
          id: string
          started_at: string
          status: Database["public"]["Enums"]["progress_status"]
          user_id: string
        }
        Insert: {
          challenge_id: string
          commitment_note?: string | null
          completed_at?: string | null
          id?: string
          started_at?: string
          status?: Database["public"]["Enums"]["progress_status"]
          user_id: string
        }
        Update: {
          challenge_id?: string
          commitment_note?: string | null
          completed_at?: string | null
          id?: string
          started_at?: string
          status?: Database["public"]["Enums"]["progress_status"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_progress_challenge_id_fkey"
            columns: ["challenge_id"]
            isOneToOne: false
            referencedRelation: "challenges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_progress_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      votes: {
        Row: {
          challenge_id: string | null
          created_at: string
          id: string
          post_id: string | null
          user_id: string
          verdict: boolean
        }
        Insert: {
          challenge_id?: string | null
          created_at?: string
          id?: string
          post_id?: string | null
          user_id: string
          verdict: boolean
        }
        Update: {
          challenge_id?: string | null
          created_at?: string
          id?: string
          post_id?: string | null
          user_id?: string
          verdict?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "votes_challenge_id_fkey"
            columns: ["challenge_id"]
            isOneToOne: false
            referencedRelation: "challenges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "votes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "votes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: { Args: { _user_id: string }; Returns: boolean }
      process_challenge_voting: { Args: never; Returns: undefined }
      process_proof_voting: { Args: never; Returns: undefined }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
      challenge_category:
        | "health"
        | "fitness"
        | "learning"
        | "productivity"
        | "creativity"
        | "social"
        | "finance"
        | "mindfulness"
        | "other"
      challenge_status: "pending" | "active" | "rejected" | "completed"
      media_type: "image" | "video" | "none"
      notification_type:
        | "follow"
        | "like"
        | "comment"
        | "challenge_approved"
        | "challenge_rejected"
        | "proof_approved"
        | "proof_rejected"
        | "new_participant"
        | "voting_result"
      post_status: "active" | "pending_review" | "approved" | "rejected"
      post_type: "challenge" | "update" | "final_proof"
      progress_status: "started" | "pending_review" | "succeeded" | "failed"
      thread_status:
        | "voting"
        | "approved"
        | "rejected"
        | "in_progress"
        | "completed"
        | "failed"
      thread_type: "proposal" | "commitment"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "moderator", "user"],
      challenge_category: [
        "health",
        "fitness",
        "learning",
        "productivity",
        "creativity",
        "social",
        "finance",
        "mindfulness",
        "other",
      ],
      challenge_status: ["pending", "active", "rejected", "completed"],
      media_type: ["image", "video", "none"],
      notification_type: [
        "follow",
        "like",
        "comment",
        "challenge_approved",
        "challenge_rejected",
        "proof_approved",
        "proof_rejected",
        "new_participant",
        "voting_result",
      ],
      post_status: ["active", "pending_review", "approved", "rejected"],
      post_type: ["challenge", "update", "final_proof"],
      progress_status: ["started", "pending_review", "succeeded", "failed"],
      thread_status: [
        "voting",
        "approved",
        "rejected",
        "in_progress",
        "completed",
        "failed",
      ],
      thread_type: ["proposal", "commitment"],
    },
  },
} as const
