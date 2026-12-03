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
      ai_conversations: {
        Row: {
          created_at: string
          id: string
          kind: string
          salon_id: string
          title: string
          unread: boolean
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind?: string
          salon_id: string
          title?: string
          unread?: boolean
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          salon_id?: string
          title?: string
          unread?: boolean
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_conversations_salon_id_fkey"
            columns: ["salon_id"]
            isOneToOne: false
            referencedRelation: "salons"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_messages: {
        Row: {
          content: NonNullable<Json>
          conversation_id: string
          created_at: string
          id: number
          role: string
          salon_id: string
        }
        ComputedFields: never
        Insert: {
          content: NonNullable<Json>
          conversation_id: string
          created_at?: string
          id?: never
          role: string
          salon_id: string
        }
        Update: {
          content?: NonNullable<Json>
          conversation_id?: string
          created_at?: string
          id?: never
          role?: string
          salon_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "ai_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_messages_salon_id_fkey"
            columns: ["salon_id"]
            isOneToOne: false
            referencedRelation: "salons"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_pending_actions: {
        Row: {
          amount_try: number | null
          conversation_id: string | null
          created_at: string
          decided_at: string | null
          decided_by: string | null
          id: string
          input: NonNullable<Json>
          result: Json | null
          salon_id: string
          status: string
          summary: string
          tool_name: string
        }
        ComputedFields: never
        Insert: {
          amount_try?: number | null
          conversation_id?: string | null
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          id?: string
          input: NonNullable<Json>
          result?: Json | null
          salon_id: string
          status?: string
          summary: string
          tool_name: string
        }
        Update: {
          amount_try?: number | null
          conversation_id?: string | null
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          id?: string
          input?: NonNullable<Json>
          result?: Json | null
          salon_id?: string
          status?: string
          summary?: string
          tool_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_pending_actions_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "ai_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_pending_actions_salon_id_fkey"
            columns: ["salon_id"]
            isOneToOne: false
            referencedRelation: "salons"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_usage: {
        Row: {
          cache_read_tokens: number
          cache_write_tokens: number
          input_tokens: number
          month: string
          output_tokens: number
          salon_id: string
        }
        ComputedFields: never
        Insert: {
          cache_read_tokens?: number
          cache_write_tokens?: number
          input_tokens?: number
          month: string
          output_tokens?: number
          salon_id: string
        }
        Update: {
          cache_read_tokens?: number
          cache_write_tokens?: number
          input_tokens?: number
          month?: string
          output_tokens?: number
          salon_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_usage_salon_id_fkey"
            columns: ["salon_id"]
            isOneToOne: false
            referencedRelation: "salons"
            referencedColumns: ["id"]
          },
        ]
      }
      appointment_services: {
        Row: {
          appointment_id: string
          salon_id: string
          service_id: string
        }
        ComputedFields: never
        Insert: {
          appointment_id: string
          salon_id: string
          service_id: string
        }
        Update: {
          appointment_id?: string
          salon_id?: string
          service_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointment_services_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointment_services_salon_id_fkey"
            columns: ["salon_id"]
            isOneToOne: false
            referencedRelation: "salons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointment_services_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "service_catalog"
            referencedColumns: ["id"]
          },
        ]
      }
      appointments: {
        Row: {
          client_id: string
          created_at: string
          employee_id: string | null
          ends_at: string
          id: string
          note: string | null
          salon_id: string
          source: string
          starts_at: string
          status: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string
          employee_id?: string | null
          ends_at: string
          id?: string
          note?: string | null
          salon_id: string
          source?: string
          starts_at: string
          status?: string
        }
        Update: {
          client_id?: string
          created_at?: string
          employee_id?: string | null
          ends_at?: string
          id?: string
          note?: string | null
          salon_id?: string
          source?: string
          starts_at?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointments_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_salon_id_fkey"
            columns: ["salon_id"]
            isOneToOne: false
            referencedRelation: "salons"
            referencedColumns: ["id"]
          },
        ]
      }
      booking_settings: {
        Row: {
          max_days_ahead: number
          min_notice_minutes: number
          online_enabled: boolean
          salon_id: string
          slot_minutes: number
          updated_at: string
          working_hours: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          max_days_ahead?: number
          min_notice_minutes?: number
          online_enabled?: boolean
          salon_id: string
          slot_minutes?: number
          updated_at?: string
          working_hours?: NonNullable<Json>
        }
        Update: {
          max_days_ahead?: number
          min_notice_minutes?: number
          online_enabled?: boolean
          salon_id?: string
          slot_minutes?: number
          updated_at?: string
          working_hours?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "booking_settings_salon_id_fkey"
            columns: ["salon_id"]
            isOneToOne: true
            referencedRelation: "salons"
            referencedColumns: ["id"]
          },
        ]
      }
      clients: {
        Row: {
          created_at: string
          full_name: string
          id: string
          note: string | null
          phone: string | null
          salon_id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          full_name: string
          id?: string
          note?: string | null
          phone?: string | null
          salon_id: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          full_name?: string
          id?: string
          note?: string | null
          phone?: string | null
          salon_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "clients_salon_id_fkey"
            columns: ["salon_id"]
            isOneToOne: false
            referencedRelation: "salons"
            referencedColumns: ["id"]
          },
        ]
      }
      closed_dates: {
        Row: {
          date: string
          employee_id: string | null
          id: string
          reason: string | null
          salon_id: string
        }
        ComputedFields: never
        Insert: {
          date: string
          employee_id?: string | null
          id?: string
          reason?: string | null
          salon_id: string
        }
        Update: {
          date?: string
          employee_id?: string | null
          id?: string
          reason?: string | null
          salon_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "closed_dates_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "closed_dates_salon_id_fkey"
            columns: ["salon_id"]
            isOneToOne: false
            referencedRelation: "salons"
            referencedColumns: ["id"]
          },
        ]
      }
      employees: {
        Row: {
          accepts_online: boolean
          color: string
          created_at: string
          full_name: string
          id: string
          is_active: boolean
          monthly_salary: number
          phone: string | null
          pin_hash: string | null
          salon_id: string
          sort_order: number
          title: string | null
        }
        ComputedFields: never
        Insert: {
          accepts_online?: boolean
          color?: string
          created_at?: string
          full_name: string
          id?: string
          is_active?: boolean
          monthly_salary?: number
          phone?: string | null
          pin_hash?: string | null
          salon_id: string
          sort_order?: number
          title?: string | null
        }
        Update: {
          accepts_online?: boolean
          color?: string
          created_at?: string
          full_name?: string
          id?: string
          is_active?: boolean
          monthly_salary?: number
          phone?: string | null
          pin_hash?: string | null
          salon_id?: string
          sort_order?: number
          title?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "employees_salon_id_fkey"
            columns: ["salon_id"]
            isOneToOne: false
            referencedRelation: "salons"
            referencedColumns: ["id"]
          },
        ]
      }
      expense_months: {
        Row: {
          month: string
          salon_id: string
        }
        ComputedFields: never
        Insert: {
          month: string
          salon_id: string
        }
        Update: {
          month?: string
          salon_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "expense_months_salon_id_fkey"
            columns: ["salon_id"]
            isOneToOne: false
            referencedRelation: "salons"
            referencedColumns: ["id"]
          },
        ]
      }
      expenses: {
        Row: {
          amount: number
          category: string
          created_at: string
          employee_id: string | null
          id: string
          is_recurring: boolean
          label: string
          month: string
          salon_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          category: string
          created_at?: string
          employee_id?: string | null
          id?: string
          is_recurring?: boolean
          label: string
          month: string
          salon_id: string
        }
        Update: {
          amount?: number
          category?: string
          created_at?: string
          employee_id?: string | null
          id?: string
          is_recurring?: boolean
          label?: string
          month?: string
          salon_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "expenses_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_salon_id_fkey"
            columns: ["salon_id"]
            isOneToOne: false
            referencedRelation: "salons"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          created_at: string
          id: string
          method: string
          salon_id: string
          visit_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          method: string
          salon_id: string
          visit_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          method?: string
          salon_id?: string
          visit_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_salon_id_fkey"
            columns: ["salon_id"]
            isOneToOne: false
            referencedRelation: "salons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_visit_id_fkey"
            columns: ["visit_id"]
            isOneToOne: false
            referencedRelation: "visits"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_admins: {
        Row: {
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          full_name: string | null
          id: string
          phone: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id: string
          phone?: string | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          phone?: string | null
        }
        Relationships: []
      }
      salon_admins: {
        Row: {
          created_at: string
          role: string
          salon_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          role?: string
          salon_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          role?: string
          salon_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "salon_admins_salon_id_fkey"
            columns: ["salon_id"]
            isOneToOne: false
            referencedRelation: "salons"
            referencedColumns: ["id"]
          },
        ]
      }
      salon_customers: {
        Row: {
          id: string
          joined_at: string
          salon_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          joined_at?: string
          salon_id: string
          user_id: string
        }
        Update: {
          id?: string
          joined_at?: string
          salon_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "salon_customers_salon_id_fkey"
            columns: ["salon_id"]
            isOneToOne: false
            referencedRelation: "salons"
            referencedColumns: ["id"]
          },
        ]
      }
      salon_domains: {
        Row: {
          created_at: string
          domain: string
          domain_type: string
          id: string
          is_primary: boolean
          last_checked_at: string | null
          salon_id: string
          ssl_status: string | null
          vercel_verification: Json | null
          verification_status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          domain: string
          domain_type: string
          id?: string
          is_primary?: boolean
          last_checked_at?: string | null
          salon_id: string
          ssl_status?: string | null
          vercel_verification?: Json | null
          verification_status?: string
        }
        Update: {
          created_at?: string
          domain?: string
          domain_type?: string
          id?: string
          is_primary?: boolean
          last_checked_at?: string | null
          salon_id?: string
          ssl_status?: string | null
          vercel_verification?: Json | null
          verification_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "salon_domains_salon_id_fkey"
            columns: ["salon_id"]
            isOneToOne: false
            referencedRelation: "salons"
            referencedColumns: ["id"]
          },
        ]
      }
      salon_meta_accounts: {
        Row: {
          ad_account_id: string
          created_at: string
          currency: string | null
          daily_budget_cap: number
          ig_account_id: string | null
          last_checked_at: string | null
          page_id: string | null
          salon_id: string
          status: string
          target_lat: number | null
          target_lng: number | null
          target_radius_km: number
          timezone: string | null
          updated_at: string
          whatsapp_number: string | null
        }
        ComputedFields: never
        Insert: {
          ad_account_id: string
          created_at?: string
          currency?: string | null
          daily_budget_cap?: number
          ig_account_id?: string | null
          last_checked_at?: string | null
          page_id?: string | null
          salon_id: string
          status?: string
          target_lat?: number | null
          target_lng?: number | null
          target_radius_km?: number
          timezone?: string | null
          updated_at?: string
          whatsapp_number?: string | null
        }
        Update: {
          ad_account_id?: string
          created_at?: string
          currency?: string | null
          daily_budget_cap?: number
          ig_account_id?: string | null
          last_checked_at?: string | null
          page_id?: string | null
          salon_id?: string
          status?: string
          target_lat?: number | null
          target_lng?: number | null
          target_radius_km?: number
          timezone?: string | null
          updated_at?: string
          whatsapp_number?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "salon_meta_accounts_salon_id_fkey"
            columns: ["salon_id"]
            isOneToOne: true
            referencedRelation: "salons"
            referencedColumns: ["id"]
          },
        ]
      }
      salon_security: {
        Row: {
          owner_pin_hash: string | null
          pin_failed_count: number
          pin_locked_until: string | null
          salon_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          owner_pin_hash?: string | null
          pin_failed_count?: number
          pin_locked_until?: string | null
          salon_id: string
          updated_at?: string
        }
        Update: {
          owner_pin_hash?: string | null
          pin_failed_count?: number
          pin_locked_until?: string | null
          salon_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "salon_security_salon_id_fkey"
            columns: ["salon_id"]
            isOneToOne: true
            referencedRelation: "salons"
            referencedColumns: ["id"]
          },
        ]
      }
      salons: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          name: string
          slug: string
          status: string
          template_id: string
          timezone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          name: string
          slug: string
          status?: string
          template_id: string
          timezone?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string
          slug?: string
          status?: string
          template_id?: string
          timezone?: string
          updated_at?: string
        }
        Relationships: []
      }
      service_catalog: {
        Row: {
          created_at: string
          default_price: number | null
          duration_min: number
          id: string
          is_active: boolean
          name: string
          salon_id: string
          show_online: boolean
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          default_price?: number | null
          duration_min?: number
          id?: string
          is_active?: boolean
          name: string
          salon_id: string
          show_online?: boolean
          sort_order?: number
        }
        Update: {
          created_at?: string
          default_price?: number | null
          duration_min?: number
          id?: string
          is_active?: boolean
          name?: string
          salon_id?: string
          show_online?: boolean
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "service_catalog_salon_id_fkey"
            columns: ["salon_id"]
            isOneToOne: false
            referencedRelation: "salons"
            referencedColumns: ["id"]
          },
        ]
      }
      services: {
        Row: {
          created_at: string
          description: string | null
          id: string
          image_url: string | null
          is_active: boolean
          name: string
          price_text: string | null
          salon_id: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          name: string
          price_text?: string | null
          salon_id: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          name?: string
          price_text?: string | null
          salon_id?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "services_salon_id_fkey"
            columns: ["salon_id"]
            isOneToOne: false
            referencedRelation: "salons"
            referencedColumns: ["id"]
          },
        ]
      }
      site_content: {
        Row: {
          content: NonNullable<Json>
          id: string
          logo_url: string | null
          salon_id: string
          theme: NonNullable<Json>
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          content?: NonNullable<Json>
          id?: string
          logo_url?: string | null
          salon_id: string
          theme?: NonNullable<Json>
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          content?: NonNullable<Json>
          id?: string
          logo_url?: string | null
          salon_id?: string
          theme?: NonNullable<Json>
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "site_content_salon_id_fkey"
            columns: ["salon_id"]
            isOneToOne: true
            referencedRelation: "salons"
            referencedColumns: ["id"]
          },
        ]
      }
      visit_items: {
        Row: {
          created_at: string
          employee_id: string | null
          id: string
          salon_id: string
          service_id: string | null
          service_name: string
          staff_price: number
          system_price: number | null
          updated_at: string
          visit_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          employee_id?: string | null
          id?: string
          salon_id: string
          service_id?: string | null
          service_name: string
          staff_price: number
          system_price?: number | null
          updated_at?: string
          visit_id: string
        }
        Update: {
          created_at?: string
          employee_id?: string | null
          id?: string
          salon_id?: string
          service_id?: string | null
          service_name?: string
          staff_price?: number
          system_price?: number | null
          updated_at?: string
          visit_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "visit_items_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visit_items_salon_id_fkey"
            columns: ["salon_id"]
            isOneToOne: false
            referencedRelation: "salons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visit_items_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "service_catalog"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visit_items_visit_id_fkey"
            columns: ["visit_id"]
            isOneToOne: false
            referencedRelation: "visits"
            referencedColumns: ["id"]
          },
        ]
      }
      visits: {
        Row: {
          appointment_id: string | null
          client_id: string
          closed_by: string | null
          id: string
          opened_at: string
          paid_at: string | null
          paid_total: number | null
          salon_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          appointment_id?: string | null
          client_id: string
          closed_by?: string | null
          id?: string
          opened_at?: string
          paid_at?: string | null
          paid_total?: number | null
          salon_id: string
          status?: string
        }
        Update: {
          appointment_id?: string | null
          client_id?: string
          closed_by?: string | null
          id?: string
          opened_at?: string
          paid_at?: string | null
          paid_total?: number | null
          salon_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "visits_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visits_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visits_salon_id_fkey"
            columns: ["salon_id"]
            isOneToOne: false
            referencedRelation: "salons"
            referencedColumns: ["id"]
          },
        ]
      }
      wheel_prize_templates: {
        Row: {
          amount_tl: number | null
          id: string
          is_active: boolean
          is_display_only: boolean
          is_empty: boolean
          label: string
          sort_order: number
          weight: number
        }
        ComputedFields: never
        Insert: {
          amount_tl?: number | null
          id?: string
          is_active?: boolean
          is_display_only?: boolean
          is_empty?: boolean
          label: string
          sort_order?: number
          weight?: number
        }
        Update: {
          amount_tl?: number | null
          id?: string
          is_active?: boolean
          is_display_only?: boolean
          is_empty?: boolean
          label?: string
          sort_order?: number
          weight?: number
        }
        Relationships: []
      }
      wheel_prizes: {
        Row: {
          amount_tl: number | null
          id: string
          is_active: boolean
          is_display_only: boolean
          is_empty: boolean
          label: string
          salon_id: string
          sort_order: number
          weight: number
        }
        ComputedFields: never
        Insert: {
          amount_tl?: number | null
          id?: string
          is_active?: boolean
          is_display_only?: boolean
          is_empty?: boolean
          label: string
          salon_id: string
          sort_order?: number
          weight?: number
        }
        Update: {
          amount_tl?: number | null
          id?: string
          is_active?: boolean
          is_display_only?: boolean
          is_empty?: boolean
          label?: string
          salon_id?: string
          sort_order?: number
          weight?: number
        }
        Relationships: [
          {
            foreignKeyName: "wheel_prizes_salon_id_fkey"
            columns: ["salon_id"]
            isOneToOne: false
            referencedRelation: "salons"
            referencedColumns: ["id"]
          },
        ]
      }
      wheel_spins: {
        Row: {
          amount_tl: number | null
          customer_name: string | null
          customer_phone: string | null
          id: string
          prize_id: string | null
          prize_label: string
          redeemed: boolean
          redeemed_at: string | null
          redeemed_by: string | null
          salon_id: string
          spun_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount_tl?: number | null
          customer_name?: string | null
          customer_phone?: string | null
          id?: string
          prize_id?: string | null
          prize_label: string
          redeemed?: boolean
          redeemed_at?: string | null
          redeemed_by?: string | null
          salon_id: string
          spun_at?: string
          user_id?: string | null
        }
        Update: {
          amount_tl?: number | null
          customer_name?: string | null
          customer_phone?: string | null
          id?: string
          prize_id?: string | null
          prize_label?: string
          redeemed?: boolean
          redeemed_at?: string | null
          redeemed_by?: string | null
          salon_id?: string
          spun_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "wheel_spins_prize_id_fkey"
            columns: ["prize_id"]
            isOneToOne: false
            referencedRelation: "wheel_prizes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wheel_spins_salon_id_fkey"
            columns: ["salon_id"]
            isOneToOne: false
            referencedRelation: "salons"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      add_ai_usage: {
        Args: {
          p_cache_read: number
          p_cache_write: number
          p_input: number
          p_output: number
          p_salon_id: string
        }
        Returns: undefined
      }
      create_salon_self_service: {
        Args: {
          p_name: string
          p_root_domain: string
          p_slug: string
          p_template_id: string
        }
        Returns: {
          created_at: string
          created_by: string | null
          id: string
          name: string
          slug: string
          status: string
          template_id: string
          timezone: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "salons"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      custom_access_token_hook: { Args: { event: Json }; Returns: Json }
      ensure_month_expenses: {
        Args: { p_month: string; p_salon_id: string }
        Returns: undefined
      }
      get_salon_wheel_spins: {
        Args: { p_salon_id: string }
        Returns: {
          amount_tl: number
          customer_name: string
          customer_phone: string
          id: string
          prize_label: string
          redeemed: boolean
          redeemed_at: string
          spun_at: string
        }[]
      }
      is_salon_admin: { Args: { p_salon_id: string }; Returns: boolean }
      mark_wheel_spin_redeemed: {
        Args: { p_spin_id: string }
        Returns: undefined
      }
      pay_visit: {
        Args: { p_paid_total: number; p_payments: Json; p_visit_id: string }
        Returns: undefined
      }
      provision_salon_wheel_prizes: {
        Args: { p_salon_id: string }
        Returns: undefined
      }
      seed_salon_operations: {
        Args: { p_salon_id: string }
        Returns: undefined
      }
      spin_wheel_public: {
        Args: { p_name: string; p_phone: string; p_salon_id: string }
        Returns: {
          amount_tl: number | null
          customer_name: string | null
          customer_phone: string | null
          id: string
          prize_id: string | null
          prize_label: string
          redeemed: boolean
          redeemed_at: string | null
          redeemed_by: string | null
          salon_id: string
          spun_at: string
          user_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "wheel_spins"
          isOneToOne: true
          isSetofReturn: false
        }
      }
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
