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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      contact_messages: {
        Row: {
          created_at: string
          email: string
          id: string
          message: string
          name: string
          subject: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          message: string
          name: string
          subject: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          message?: string
          name?: string
          subject?: string
        }
        Relationships: []
      }
      donation_orders: {
        Row: {
          amount_cents: number
          anonymous: boolean
          created_at: string
          email: string
          frequency: string
          id: string
          message: string
          name: string
          phone: string
          stripe_session_id: string | null
          subscription_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          anonymous?: boolean
          created_at?: string
          email: string
          frequency: string
          id?: string
          message?: string
          name?: string
          phone?: string
          stripe_session_id?: string | null
          subscription_id?: string | null
        }
        Update: {
          amount_cents?: number
          anonymous?: boolean
          created_at?: string
          email?: string
          frequency?: string
          id?: string
          message?: string
          name?: string
          phone?: string
          stripe_session_id?: string | null
          subscription_id?: string | null
        }
        Relationships: []
      }
      donations: {
        Row: {
          amount_cents: number
          created_at: string
          currency: string
          id: string
          order_id: string
          paid_at: string
          payment_id: string
          payment_status: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          created_at?: string
          currency: string
          id?: string
          order_id: string
          paid_at: string
          payment_id: string
          payment_status?: string
        }
        Update: {
          amount_cents?: number
          created_at?: string
          currency?: string
          id?: string
          order_id?: string
          paid_at?: string
          payment_id?: string
          payment_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "donations_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "donation_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          capacity: number
          created_at: string
          currency: string
          description: string
          hidden_ticket_types: string[]
          id: string
          poster_url: string | null
          price_cents: number
          price_couple_cents: number | null
          price_honorable_cents: number | null
          price_honorable_couple_cents: number | null
          price_sponsor_cents: number | null
          price_student_cents: number | null
          published: boolean
          starts_at: string
          tickets_sold: number
          title: string
          updated_at: string
          venue: string
          zelle_qr_url: string | null
        }
        ComputedFields: never
        Insert: {
          capacity?: number
          created_at?: string
          currency?: string
          description?: string
          hidden_ticket_types?: string[]
          id?: string
          poster_url?: string | null
          price_cents?: number
          price_couple_cents?: number | null
          price_honorable_cents?: number | null
          price_honorable_couple_cents?: number | null
          price_sponsor_cents?: number | null
          price_student_cents?: number | null
          published?: boolean
          starts_at: string
          tickets_sold?: number
          title: string
          updated_at?: string
          venue?: string
          zelle_qr_url?: string | null
        }
        Update: {
          capacity?: number
          created_at?: string
          currency?: string
          description?: string
          hidden_ticket_types?: string[]
          id?: string
          poster_url?: string | null
          price_cents?: number
          price_couple_cents?: number | null
          price_honorable_cents?: number | null
          price_honorable_couple_cents?: number | null
          price_sponsor_cents?: number | null
          price_student_cents?: number | null
          published?: boolean
          starts_at?: string
          tickets_sold?: number
          title?: string
          updated_at?: string
          venue?: string
          zelle_qr_url?: string | null
        }
        Relationships: []
      }
      live_links: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          title: string
          updated_at: string
          url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          title?: string
          updated_at?: string
          url: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          title?: string
          updated_at?: string
          url?: string
        }
        Relationships: []
      }
      payment_receipts: {
        Row: {
          access_token: string
          created_at: string
          details: NonNullable<Json>
          id: string
          kind: string
          source_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          access_token?: string
          created_at?: string
          details: NonNullable<Json>
          id?: string
          kind: string
          source_id: string
          status?: string
        }
        Update: {
          access_token?: string
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          kind?: string
          source_id?: string
          status?: string
        }
        Relationships: []
      }
      payment_recording_config: {
        Row: {
          id: boolean
          secret_digest: string
        }
        ComputedFields: never
        Insert: {
          id?: boolean
          secret_digest: string
        }
        Update: {
          id?: boolean
          secret_digest?: string
        }
        Relationships: []
      }
      ticket_admissions: {
        Row: {
          id: string
          redeemed_at: string | null
          redeemed_by: string | null
          seat_number: number
          ticket_id: string
          token: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          redeemed_at?: string | null
          redeemed_by?: string | null
          seat_number: number
          ticket_id: string
          token?: string
        }
        Update: {
          id?: string
          redeemed_at?: string | null
          redeemed_by?: string | null
          seat_number?: number
          ticket_id?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "ticket_admissions_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      ticket_bookings: {
        Row: {
          access_token: string
          amount_cents: number
          created_at: string
          currency: string
          email: string
          event_id: string
          id: string
          name: string
          payment_method: string
          phone: string
          quantity: number
          reference: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          ticket_id: string | null
          ticket_type: string
        }
        ComputedFields: never
        Insert: {
          access_token?: string
          amount_cents: number
          created_at?: string
          currency: string
          email: string
          event_id: string
          id?: string
          name: string
          payment_method?: string
          phone?: string
          quantity: number
          reference?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          ticket_id?: string | null
          ticket_type: string
        }
        Update: {
          access_token?: string
          amount_cents?: number
          created_at?: string
          currency?: string
          email?: string
          event_id?: string
          id?: string
          name?: string
          payment_method?: string
          phone?: string
          quantity?: number
          reference?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          ticket_id?: string | null
          ticket_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "ticket_bookings_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ticket_bookings_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      tickets: {
        Row: {
          amount_cents: number
          buyer_email: string | null
          buyer_name: string | null
          created_at: string
          currency: string
          event_id: string
          id: string
          payment_status: string
          quantity: number
          stripe_session_id: string
          ticket_code: string
          ticket_type: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          buyer_email?: string | null
          buyer_name?: string | null
          created_at?: string
          currency: string
          event_id: string
          id?: string
          payment_status?: string
          quantity: number
          stripe_session_id: string
          ticket_code?: string
          ticket_type?: string
        }
        Update: {
          amount_cents?: number
          buyer_email?: string | null
          buyer_name?: string | null
          created_at?: string
          currency?: string
          event_id?: string
          id?: string
          payment_status?: string
          quantity?: number
          stripe_session_id?: string
          ticket_code?: string
          ticket_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "tickets_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      configure_payment_recording: {
        Args: { p_secret: string }
        Returns: undefined
      }
      create_ticket_booking: {
        Args: {
          p_email: string
          p_event_id: string
          p_method: string
          p_name: string
          p_phone: string
          p_quantity: number
          p_ticket_type: string
        }
        Returns: Json
      }
      get_payment_receipt: { Args: { p_token: string }; Returns: Json }
      get_ticket_booking: { Args: { p_token: string }; Returns: Json }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      manage_donation: {
        Args: { p_action: string; p_data: Json; p_secret: string }
        Returns: Json
      }
      payment_recording_authorized: {
        Args: { p_secret: string }
        Returns: boolean
      }
      receipt_for_payment: {
        Args: { p_kind: string; p_payment_id: string; p_secret: string }
        Returns: string
      }
      record_ticket:
        | {
            Args: {
              p_amount: number
              p_currency: string
              p_email: string
              p_event_id: string
              p_name: string
              p_quantity: number
              p_secret: string
              p_session_id: string
            }
            Returns: Json
          }
        | {
            Args: {
              p_amount: number
              p_currency: string
              p_email: string
              p_event_id: string
              p_name: string
              p_quantity: number
              p_secret: string
              p_session_id: string
              p_ticket_type: string
            }
            Returns: Json
          }
      review_ticket_booking: {
        Args: { p_action: string; p_booking_id: string }
        Returns: Json
      }
      update_payment_status: {
        Args: { p_payment_id: string; p_secret: string; p_status: string }
        Returns: undefined
      }
      validate_ticket_entry: {
        Args: { p_event_id: string; p_redeem?: boolean; p_token: string }
        Returns: Json
      }
    }
    Enums: {
      app_role: "admin" | "user"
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
      app_role: ["admin", "user"],
    },
  },
} as const
