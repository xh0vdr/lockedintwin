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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      admin_actions: {
        Row: {
          action: string
          admin_id: string
          created_at: string
          id: string
          outcome: string
          reason: string | null
          target_id: string | null
          target_type: string
          target_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          admin_id: string
          created_at?: string
          id?: string
          outcome?: string
          reason?: string | null
          target_id?: string | null
          target_type: string
          target_user_id?: string | null
        }
        Update: {
          action?: string
          admin_id?: string
          created_at?: string
          id?: string
          outcome?: string
          reason?: string | null
          target_id?: string | null
          target_type?: string
          target_user_id?: string | null
        }
        Relationships: []
      }
      blocks: {
        Row: {
          blocked_id: string
          blocker_id: string
          created_at: string
        }
        ComputedFields: never
        Insert: {
          blocked_id: string
          blocker_id: string
          created_at?: string
        }
        Update: {
          blocked_id?: string
          blocker_id?: string
          created_at?: string
        }
        Relationships: []
      }
      daily_comments: {
        Row: {
          body: string
          created_at: string
          id: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          post_id: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "daily_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_posts: {
        Row: {
          caption: string | null
          created_at: string
          id: string
          image_paths: string[]
          post_date: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          caption?: string | null
          created_at?: string
          id?: string
          image_paths: string[]
          post_date?: never
          user_id: string
        }
        Update: {
          caption?: string | null
          created_at?: string
          id?: string
          image_paths?: string[]
          post_date?: never
          user_id?: string
        }
        Relationships: []
      }
      daily_reactions: {
        Row: {
          created_at: string
          id: string
          post_id: string
          reaction: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          post_id: string
          reaction: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          post_id?: string
          reaction?: string
          user_id?: string
        }
        Relationships: []
      }
      deletion_log: {
        Row: {
          deleted_at: string
          deleted_by: string | null
          deleted_by_is_admin: boolean
          id: string
          row_data: NonNullable<Json>
          row_id: string | null
          row_user_id: string | null
          table_name: string
        }
        ComputedFields: never
        Insert: {
          deleted_at?: string
          deleted_by?: string | null
          deleted_by_is_admin?: boolean
          id?: string
          row_data: NonNullable<Json>
          row_id?: string | null
          row_user_id?: string | null
          table_name: string
        }
        Update: {
          deleted_at?: string
          deleted_by?: string | null
          deleted_by_is_admin?: boolean
          id?: string
          row_data?: NonNullable<Json>
          row_id?: string | null
          row_user_id?: string | null
          table_name?: string
        }
        Relationships: []
      }
      drafts: {
        Row: {
          body: NonNullable<Json>
          kind: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: NonNullable<Json>
          kind: string
          updated_at?: string
          user_id: string
        }
        Update: {
          body?: NonNullable<Json>
          kind?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      follows: {
        Row: {
          created_at: string
          followee_id: string
          follower_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          followee_id: string
          follower_id: string
        }
        Update: {
          created_at?: string
          followee_id?: string
          follower_id?: string
        }
        Relationships: []
      }
      friend_requests: {
        Row: {
          created_at: string
          id: string
          receiver_id: string
          responded_at: string | null
          sender_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          receiver_id: string
          responded_at?: string | null
          sender_id: string
          status?: string
        }
        Update: {
          created_at?: string
          id?: string
          receiver_id?: string
          responded_at?: string | null
          sender_id?: string
          status?: string
        }
        Relationships: []
      }
      goal_viewers: {
        Row: {
          access: string
          created_at: string
          goal_id: string
          is_partner: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          access?: string
          created_at?: string
          goal_id: string
          is_partner?: boolean
          user_id: string
        }
        Update: {
          access?: string
          created_at?: string
          goal_id?: string
          is_partner?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "goal_viewers_goal_id_fkey"
            columns: ["goal_id"]
            isOneToOne: false
            referencedRelation: "goals"
            referencedColumns: ["id"]
          },
        ]
      }
      goals: {
        Row: {
          audience: string
          buddy_id: string | null
          category: string
          checkin_every: string
          created_at: string
          deadline: string
          description: string | null
          format: string
          id: string
          pinned: boolean
          starts_at: string
          status: string
          success_criterion: string | null
          title: string
          user_id: string
          why: string | null
        }
        ComputedFields: never
        Insert: {
          audience?: string
          buddy_id?: string | null
          category: string
          checkin_every?: string
          created_at?: string
          deadline: string
          description?: string | null
          format?: string
          id?: string
          pinned?: boolean
          starts_at?: string
          status?: string
          success_criterion?: string | null
          title: string
          user_id: string
          why?: string | null
        }
        Update: {
          audience?: string
          buddy_id?: string | null
          category?: string
          checkin_every?: string
          created_at?: string
          deadline?: string
          description?: string | null
          format?: string
          id?: string
          pinned?: boolean
          starts_at?: string
          status?: string
          success_criterion?: string | null
          title?: string
          user_id?: string
          why?: string | null
        }
        Relationships: []
      }
      hype_reactions: {
        Row: {
          created_at: string
          id: string
          post_id: string
          reaction: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          post_id: string
          reaction: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          post_id?: string
          reaction?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "hype_reactions_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "sealed_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          body: string
          created_at: string
          id: string
          read_at: string | null
          receiver_id: string
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          read_at?: string | null
          receiver_id: string
          sender_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          read_at?: string | null
          receiver_id?: string
          sender_id?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          created_at: string
          data: NonNullable<Json>
          id: string
          read: boolean
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          read?: boolean
          type: string
          user_id: string
        }
        Update: {
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          read?: boolean
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_emoji: string | null
          avatar_url: string | null
          bonus_freezes: number
          created_at: string
          daily_cutoff_hour: number
          display_name: string | null
          id: string
          last_reminded_at: string | null
          last_seal_date: string | null
          lost_streak: number
          post_cadence: string
          streak: number
          streak_freeze_used_at: string | null
          streak_lost_at: string | null
          username: string
          vault_score: number
        }
        ComputedFields: never
        Insert: {
          avatar_emoji?: string | null
          avatar_url?: string | null
          bonus_freezes?: number
          created_at?: string
          daily_cutoff_hour?: number
          display_name?: string | null
          id: string
          last_reminded_at?: string | null
          last_seal_date?: string | null
          lost_streak?: number
          post_cadence?: string
          streak?: number
          streak_freeze_used_at?: string | null
          streak_lost_at?: string | null
          username: string
          vault_score?: number
        }
        Update: {
          avatar_emoji?: string | null
          avatar_url?: string | null
          bonus_freezes?: number
          created_at?: string
          daily_cutoff_hour?: number
          display_name?: string | null
          id?: string
          last_reminded_at?: string | null
          last_seal_date?: string | null
          lost_streak?: number
          post_cadence?: string
          streak?: number
          streak_freeze_used_at?: string | null
          streak_lost_at?: string | null
          username?: string
          vault_score?: number
        }
        Relationships: []
      }
      push_queue: {
        Row: {
          created_at: string
          notification_id: string
          ticket: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          notification_id: string
          ticket?: string
        }
        Update: {
          created_at?: string
          notification_id?: string
          ticket?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_queue_notification_id_fkey"
            columns: ["notification_id"]
            isOneToOne: true
            referencedRelation: "notifications"
            referencedColumns: ["id"]
          },
        ]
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
        ComputedFields: never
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
      reflections: {
        Row: {
          body: string | null
          challenge_id: string | null
          changed: string | null
          created_at: string
          goal_id: string | null
          id: string
          learned: string | null
          next_time: string | null
          outcome: string
          shared: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          challenge_id?: string | null
          changed?: string | null
          created_at?: string
          goal_id?: string | null
          id?: string
          learned?: string | null
          next_time?: string | null
          outcome: string
          shared?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          body?: string | null
          challenge_id?: string | null
          changed?: string | null
          created_at?: string
          goal_id?: string | null
          id?: string
          learned?: string | null
          next_time?: string | null
          outcome?: string
          shared?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reflections_challenge_id_fkey"
            columns: ["challenge_id"]
            isOneToOne: false
            referencedRelation: "team_challenges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reflections_goal_id_fkey"
            columns: ["goal_id"]
            isOneToOne: false
            referencedRelation: "goals"
            referencedColumns: ["id"]
          },
        ]
      }
      reports: {
        Row: {
          created_at: string
          details: string | null
          id: string
          reason: string
          reporter_id: string
          resolution: string | null
          resolved_at: string | null
          resolved_by: string | null
          status: string
          target_id: string
          target_type: string
          target_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          details?: string | null
          id?: string
          reason: string
          reporter_id: string
          resolution?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
          target_id: string
          target_type: string
          target_user_id?: string | null
        }
        Update: {
          created_at?: string
          details?: string | null
          id?: string
          reason?: string
          reporter_id?: string
          resolution?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
          target_id?: string
          target_type?: string
          target_user_id?: string | null
        }
        Relationships: []
      }
      reveal_comments: {
        Row: {
          body: string
          created_at: string
          goal_id: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          goal_id: string
          id?: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          goal_id?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      sealed_posts: {
        Row: {
          audio_path: string | null
          caption: string | null
          challenge_id: string | null
          client_request_id: string | null
          content_type: string
          created_at: string
          goal_id: string | null
          id: string
          is_highlight: boolean
          media_path: string | null
          media_paths: string[]
          text_content: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          audio_path?: string | null
          caption?: string | null
          challenge_id?: string | null
          client_request_id?: string | null
          content_type: string
          created_at?: string
          goal_id?: string | null
          id?: string
          is_highlight?: boolean
          media_path?: string | null
          media_paths?: string[]
          text_content?: string | null
          user_id: string
        }
        Update: {
          audio_path?: string | null
          caption?: string | null
          challenge_id?: string | null
          client_request_id?: string | null
          content_type?: string
          created_at?: string
          goal_id?: string | null
          id?: string
          is_highlight?: boolean
          media_path?: string | null
          media_paths?: string[]
          text_content?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sealed_posts_goal_id_fkey"
            columns: ["goal_id"]
            isOneToOne: false
            referencedRelation: "goals"
            referencedColumns: ["id"]
          },
        ]
      }
      team_challenges: {
        Row: {
          category: string
          created_at: string
          deadline: string
          description: string | null
          id: string
          owner_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          deadline: string
          description?: string | null
          id?: string
          owner_id: string
          title: string
        }
        Update: {
          category?: string
          created_at?: string
          deadline?: string
          description?: string | null
          id?: string
          owner_id?: string
          title?: string
        }
        Relationships: []
      }
      team_invites: {
        Row: {
          challenge_id: string
          created_at: string
          id: string
          receiver_id: string
          responded_at: string | null
          sender_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          challenge_id: string
          created_at?: string
          id?: string
          receiver_id: string
          responded_at?: string | null
          sender_id: string
          status?: string
        }
        Update: {
          challenge_id?: string
          created_at?: string
          id?: string
          receiver_id?: string
          responded_at?: string | null
          sender_id?: string
          status?: string
        }
        Relationships: []
      }
      team_members: {
        Row: {
          challenge_id: string
          joined_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          challenge_id: string
          joined_at?: string
          user_id: string
        }
        Update: {
          challenge_id?: string
          joined_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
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
      user_settings: {
        Row: {
          default_audience: string
          muted_alerts: string[]
          timezone: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          default_audience?: string
          muted_alerts?: string[]
          timezone?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          default_audience?: string
          muted_alerts?: string[]
          timezone?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_delete_seal: { Args: { _post_id: string }; Returns: undefined }
      admin_deletion_log: {
        Args: { _table?: string }
        Returns: {
          deleted_at: string
          deleted_by: string
          deleted_by_is_admin: boolean
          id: string
          row_data: Json
          row_id: string
          row_user_id: string
          table_name: string
        }[]
      }
      admin_overview: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_remove: {
        Args: { _id: string; _reason: string; _type: string }
        Returns: string[]
      }
      admin_resolve_report: {
        Args: { _id: string; _note: string; _status: string }
        Returns: undefined
      }
      are_friends: { Args: { _a: string; _b: string }; Returns: boolean }
      create_commitment: {
        Args: {
          _audience: string
          _category: string
          _checkin_every?: string
          _deadline: string
          _description?: string
          _format: string
          _partners?: string[]
          _starts_at?: string
          _success_criterion?: string
          _title: string
          _viewers?: string[]
          _why?: string
        }
        Returns: string
      }
      erase_account_data: { Args: { _uid: string }; Returns: undefined }
      get_admin_user_ids: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      get_profile_card_by_username: {
        Args: { _username: string }
        Returns: {
          avatar_emoji: string
          avatar_url: string
          display_name: string
          id: string
          streak: number
          username: string
          vault_score: number
        }[]
      }
      get_profile_cards: {
        Args: { _ids: string[] }
        Returns: {
          avatar_emoji: string
          avatar_url: string
          display_name: string
          id: string
          streak: number
          username: string
          vault_score: number
        }[]
      }
      goal_post_counts: {
        Args: Record<PropertyKey, never>
        Returns: {
          goal_id: string
          last_seal: string
          seals: number
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_challenge_revealed: { Args: { _cid: string }; Returns: boolean }
      is_goal_revealed: { Args: { _goal_id: string }; Returns: boolean }
      is_seal_in_reveal: { Args: { _post_id: string }; Returns: boolean }
      is_team_invitee: {
        Args: { _cid: string; _uid: string }
        Returns: boolean
      }
      is_team_member: { Args: { _cid: string; _uid: string }; Returns: boolean }
      leave_challenge: {
        Args: { _challenge_id: string; _user_id?: string }
        Returns: undefined
      }
      local_today: { Args: { _uid: string }; Returns: string }
      my_friend_ids: { Args: Record<PropertyKey, never>; Returns: string[] }
      my_shared_goal_ids: { Args: { _open: boolean }; Returns: string[] }
      my_teammate_ids: { Args: Record<PropertyKey, never>; Returns: string[] }
      my_vault_summary: { Args: Record<PropertyKey, never>; Returns: Json }
      notify_audience: {
        Args: { _author: string; _data: Json; _goal_id: string; _type: string }
        Returns: undefined
      }
      notify_friends: {
        Args: { _author: string; _data: Json; _type: string }
        Returns: undefined
      }
      owns_goal: { Args: { _goal_id: string }; Returns: boolean }
      purge_deletion_log: { Args: { _uid: string }; Returns: undefined }
      reset_inactive_streaks: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      search_profile_cards: {
        Args: { _query: string }
        Returns: {
          avatar_emoji: string
          avatar_url: string
          display_name: string
          id: string
          streak: number
          username: string
          vault_score: number
        }[]
      }
      server_time: { Args: Record<PropertyKey, never>; Returns: string }
      set_seal_highlight: {
        Args: { _on: boolean; _post_id: string }
        Returns: undefined
      }
      use_streak_freeze: { Args: Record<PropertyKey, never>; Returns: string }
      visible_seals: {
        Args: Record<PropertyKey, never>
        Returns: {
          challenge_id: string
          content_type: string
          created_at: string
          goal_id: string
          id: string
          user_id: string
        }[]
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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
    },
  },
} as const
