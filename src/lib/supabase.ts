import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export type Database = {
  public: {
    Tables: {
      borrowers: {
        Row: {
          id: string
          created_at: string
          name: string
          phone: string
          email: string | null
          address: string | null
          notes: string | null
          user_id: string
          is_active: boolean
          updated_at: string
        }
        Insert: {
          id?: string
          created_at?: string
          name: string
          phone: string
          email?: string | null
          address?: string | null
          notes?: string | null
          user_id: string
          is_active?: boolean
          updated_at?: string
        }
        Update: {
          id?: string
          created_at?: string
          name?: string
          phone?: string
          email?: string | null
          address?: string | null
          notes?: string | null
          user_id?: string
          is_active?: boolean
          updated_at?: string
        }
      }
      debts: {
        Row: {
          id: string
          created_at: string
          borrower_id: string
          amount: number
          interest_type: 'no_interest' | 'fixed' | 'percentage' | 'monthly_installment'
          interest_rate: number
          due_date: string
          notes: string | null
          status: 'active' | 'paid' | 'overdue'
          user_id: string
          is_active: boolean
          updated_at: string
        }
        Insert: {
          id?: string
          created_at?: string
          borrower_id: string
          amount: number
          interest_type?: 'no_interest' | 'fixed' | 'percentage' | 'monthly_installment'
          interest_rate?: number
          due_date: string
          notes?: string | null
          status?: 'active' | 'paid' | 'overdue'
          user_id: string
          is_active?: boolean
          updated_at?: string
        }
        Update: {
          id?: string
          created_at?: string
          borrower_id?: string
          amount?: number
          interest_type?: 'no_interest' | 'fixed' | 'percentage' | 'monthly_installment'
          interest_rate?: number
          due_date?: string
          notes?: string | null
          status?: 'active' | 'paid' | 'overdue'
          user_id?: string
          is_active?: boolean
          updated_at?: string
        }
      }
      payments: {
        Row: {
          id: string
          created_at: string
          debt_id: string
          amount: number
          payment_date: string
          notes: string | null
          user_id: string
          is_active: boolean
          updated_at: string
        }
        Insert: {
          id?: string
          created_at?: string
          debt_id: string
          amount: number
          payment_date: string
          notes?: string | null
          user_id: string
          is_active?: boolean
          updated_at?: string
        }
        Update: {
          id?: string
          created_at?: string
          debt_id?: string
          amount?: number
          payment_date?: string
          notes?: string | null
          user_id?: string
          is_active?: boolean
          updated_at?: string
        }
      }
      reminders: {
        Row: {
          id: string
          created_at: string
          user_id: string
          debt_id: string
          reminder_type: 'payment_due' | 'overdue' | 'custom'
          reminder_date: string
          reminder_time: string
          message: string | null
          notification_method: 'email' | 'sms' | 'both'
          is_sent: boolean
          sent_at: string | null
          is_active: boolean
          updated_at: string
        }
        Insert: {
          id?: string
          created_at?: string
          user_id: string
          debt_id: string
          reminder_type: 'payment_due' | 'overdue' | 'custom'
          reminder_date: string
          reminder_time?: string
          message?: string | null
          notification_method?: 'email' | 'sms' | 'both'
          is_sent?: boolean
          sent_at?: string | null
          is_active?: boolean
          updated_at?: string
        }
        Update: {
          id?: string
          created_at?: string
          user_id?: string
          debt_id?: string
          reminder_type?: 'payment_due' | 'overdue' | 'custom'
          reminder_date?: string
          reminder_time?: string
          message?: string | null
          notification_method?: 'email' | 'sms' | 'both'
          is_sent?: boolean
          sent_at?: string | null
          is_active?: boolean
          updated_at?: string
        }
      }
      reminder_settings: {
        Row: {
          id: string
          created_at: string
          user_id: string
          email_notifications: boolean
          sms_notifications: boolean
          payment_due_reminder_days: number
          overdue_reminder_days: number
          reminder_time: string
          updated_at: string
        }
        Insert: {
          id?: string
          created_at?: string
          user_id: string
          email_notifications?: boolean
          sms_notifications?: boolean
          payment_due_reminder_days?: number
          overdue_reminder_days?: number
          reminder_time?: string
          updated_at?: string
        }
        Update: {
          id?: string
          created_at?: string
          user_id?: string
          email_notifications?: boolean
          sms_notifications?: boolean
          payment_due_reminder_days?: number
          overdue_reminder_days?: number
          reminder_time?: string
          updated_at?: string
        }
      }
    }
    Views: {
      pending_reminders: {
        Row: {
          id: string
          user_id: string
          debt_id: string
          reminder_type: 'payment_due' | 'overdue' | 'custom'
          reminder_date: string
          reminder_time: string
          message: string | null
          notification_method: 'email' | 'sms' | 'both'
          is_sent: boolean
          sent_at: string | null
          debt_amount: number
          debt_due_date: string
          borrower_name: string
          borrower_phone: string
        }
      }
    }
  }
} 