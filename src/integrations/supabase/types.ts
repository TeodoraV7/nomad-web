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
    PostgrestVersion: "14.17"
  }
  public: {
    Tables: {
      ab_exposures: {
        Row: {
          device_type: string | null
          experiment_id: string
          exposed_at: string
          first_seen_at: string | null
          id: number
          is_internal: boolean
          landing_path: string | null
          lang: string | null
          referrer_domain: string | null
          utm_campaign: string | null
          utm_medium: string | null
          utm_source: string | null
          variant: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          device_type?: string | null
          experiment_id: string
          exposed_at?: string
          first_seen_at?: string | null
          id?: never
          is_internal?: boolean
          landing_path?: string | null
          lang?: string | null
          referrer_domain?: string | null
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          variant: string
          visitor_id: string
        }
        Update: {
          device_type?: string | null
          experiment_id?: string
          exposed_at?: string
          first_seen_at?: string | null
          id?: never
          is_internal?: boolean
          landing_path?: string | null
          lang?: string | null
          referrer_domain?: string | null
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          variant?: string
          visitor_id?: string
        }
        Relationships: []
      }
      consent_log: {
        Row: {
          consent_type: string
          created_at: string
          granted: boolean
          id: string
          policy_version: string
          signup_id: string
        }
        ComputedFields: never
        Insert: {
          consent_type: string
          created_at?: string
          granted: boolean
          id?: string
          policy_version: string
          signup_id: string
        }
        Update: {
          consent_type?: string
          created_at?: string
          granted?: boolean
          id?: string
          policy_version?: string
          signup_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "consent_log_signup_id_fkey"
            columns: ["signup_id"]
            isOneToOne: false
            referencedRelation: "waitlist_signups"
            referencedColumns: ["id"]
          },
        ]
      }
      cookie_consent_log: {
        Row: {
          created_at: string
          decision: string
          id: number
          is_internal: boolean
          landing_path: string | null
          lang: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          decision: string
          id?: never
          is_internal?: boolean
          landing_path?: string | null
          lang?: string | null
        }
        Update: {
          created_at?: string
          decision?: string
          id?: never
          is_internal?: boolean
          landing_path?: string | null
          lang?: string | null
        }
        Relationships: []
      }
      signup_attribution: {
        Row: {
          consent_analytics: boolean | null
          created_at: string
          experiment_id: string | null
          ga_client_id: string | null
          ga_session_id: string | null
          hero_variant: string | null
          is_internal: boolean
          landing_path: string | null
          referrer: string | null
          signup_id: string
          utm_campaign: string | null
          utm_content: string | null
          utm_medium: string | null
          utm_source: string | null
          utm_term: string | null
          variant: string | null
          visitor_id: string | null
        }
        ComputedFields: never
        Insert: {
          consent_analytics?: boolean | null
          created_at?: string
          experiment_id?: string | null
          ga_client_id?: string | null
          ga_session_id?: string | null
          hero_variant?: string | null
          is_internal?: boolean
          landing_path?: string | null
          referrer?: string | null
          signup_id: string
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
          variant?: string | null
          visitor_id?: string | null
        }
        Update: {
          consent_analytics?: boolean | null
          created_at?: string
          experiment_id?: string | null
          ga_client_id?: string | null
          ga_session_id?: string | null
          hero_variant?: string | null
          is_internal?: boolean
          landing_path?: string | null
          referrer?: string | null
          signup_id?: string
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
          variant?: string | null
          visitor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "signup_attribution_signup_id_fkey"
            columns: ["signup_id"]
            isOneToOne: true
            referencedRelation: "waitlist_signups"
            referencedColumns: ["id"]
          },
        ]
      }
      waitlist_signups: {
        Row: {
          child_age: string | null
          confirmed_at: string | null
          country: string
          created_at: string
          email: string
          first_accessory: string | null
          id: string
          language: string
          main_use: string | null
          status: string
          unsubscribed_at: string | null
        }
        ComputedFields: never
        Insert: {
          child_age?: string | null
          confirmed_at?: string | null
          country: string
          created_at?: string
          email: string
          first_accessory?: string | null
          id?: string
          language: string
          main_use?: string | null
          status?: string
          unsubscribed_at?: string | null
        }
        Update: {
          child_age?: string | null
          confirmed_at?: string | null
          country?: string
          created_at?: string
          email?: string
          first_accessory?: string | null
          id?: string
          language?: string
          main_use?: string | null
          status?: string
          unsubscribed_at?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      join_waitlist: { Args: { p: Json }; Returns: string }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
