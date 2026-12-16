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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      admin_actions: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          id: string
          metadata: NonNullable<Json>
          target_id: string | null
          target_type: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          target_id?: string | null
          target_type?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          target_id?: string | null
          target_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "admin_actions_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      assignment_submissions: {
        Row: {
          assignment_id: string
          attachment_path: string | null
          content: string | null
          feedback: string | null
          graded_at: string | null
          graded_by: string | null
          id: string
          score: number | null
          status: Database["public"]["Enums"]["submission_status"]
          student_id: string
          submitted_at: string
        }
        ComputedFields: never
        Insert: {
          assignment_id: string
          attachment_path?: string | null
          content?: string | null
          feedback?: string | null
          graded_at?: string | null
          graded_by?: string | null
          id?: string
          score?: number | null
          status?: Database["public"]["Enums"]["submission_status"]
          student_id: string
          submitted_at?: string
        }
        Update: {
          assignment_id?: string
          attachment_path?: string | null
          content?: string | null
          feedback?: string | null
          graded_at?: string | null
          graded_by?: string | null
          id?: string
          score?: number | null
          status?: Database["public"]["Enums"]["submission_status"]
          student_id?: string
          submitted_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "assignment_submissions_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "assignments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assignment_submissions_graded_by_fkey"
            columns: ["graded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assignment_submissions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      assignments: {
        Row: {
          attachment_path: string | null
          booking_id: string | null
          created_at: string
          description: string | null
          due_at: string | null
          id: string
          instructions: string | null
          status: Database["public"]["Enums"]["assignment_status"]
          student_id: string
          subject_id: string | null
          title: string
          tutor_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attachment_path?: string | null
          booking_id?: string | null
          created_at?: string
          description?: string | null
          due_at?: string | null
          id?: string
          instructions?: string | null
          status?: Database["public"]["Enums"]["assignment_status"]
          student_id: string
          subject_id?: string | null
          title: string
          tutor_id: string
          updated_at?: string
        }
        Update: {
          attachment_path?: string | null
          booking_id?: string | null
          created_at?: string
          description?: string | null
          due_at?: string | null
          id?: string
          instructions?: string | null
          status?: Database["public"]["Enums"]["assignment_status"]
          student_id?: string
          subject_id?: string | null
          title?: string
          tutor_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "assignments_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assignments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assignments_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assignments_tutor_id_fkey"
            columns: ["tutor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      booking_events: {
        Row: {
          actor_id: string | null
          booking_id: string
          created_at: string
          event_type: Database["public"]["Enums"]["booking_event_type"]
          from_status: Database["public"]["Enums"]["booking_status"] | null
          id: string
          metadata: NonNullable<Json>
          to_status: Database["public"]["Enums"]["booking_status"] | null
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          booking_id: string
          created_at?: string
          event_type: Database["public"]["Enums"]["booking_event_type"]
          from_status?: Database["public"]["Enums"]["booking_status"] | null
          id?: string
          metadata?: NonNullable<Json>
          to_status?: Database["public"]["Enums"]["booking_status"] | null
        }
        Update: {
          actor_id?: string | null
          booking_id?: string
          created_at?: string
          event_type?: Database["public"]["Enums"]["booking_event_type"]
          from_status?: Database["public"]["Enums"]["booking_status"] | null
          id?: string
          metadata?: NonNullable<Json>
          to_status?: Database["public"]["Enums"]["booking_status"] | null
        }
        Relationships: [
          {
            foreignKeyName: "booking_events_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_events_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      booking_participants: {
        Row: {
          booking_id: string
          created_at: string
          id: string
          role: Database["public"]["Enums"]["booking_participant_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          booking_id: string
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["booking_participant_role"]
          user_id: string
        }
        Update: {
          booking_id?: string
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["booking_participant_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "booking_participants_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_participants_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      booking_reschedule_requests: {
        Row: {
          booking_id: string
          created_at: string
          id: string
          proposed_ends_at: string
          proposed_starts_at: string
          reason: string | null
          requested_by: string
          responded_at: string | null
          responded_by: string | null
          status: Database["public"]["Enums"]["reschedule_status"]
        }
        ComputedFields: never
        Insert: {
          booking_id: string
          created_at?: string
          id?: string
          proposed_ends_at: string
          proposed_starts_at: string
          reason?: string | null
          requested_by: string
          responded_at?: string | null
          responded_by?: string | null
          status?: Database["public"]["Enums"]["reschedule_status"]
        }
        Update: {
          booking_id?: string
          created_at?: string
          id?: string
          proposed_ends_at?: string
          proposed_starts_at?: string
          reason?: string | null
          requested_by?: string
          responded_at?: string | null
          responded_by?: string | null
          status?: Database["public"]["Enums"]["reschedule_status"]
        }
        Relationships: [
          {
            foreignKeyName: "booking_reschedule_requests_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_reschedule_requests_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_reschedule_requests_responded_by_fkey"
            columns: ["responded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      bookings: {
        Row: {
          accepted_at: string | null
          agreed_hourly_rate: number
          cancellation_reason: string | null
          cancelled_at: string | null
          cancelled_by: string | null
          completed_at: string | null
          created_at: string
          currency: string
          duration_minutes: number
          education_level_id: string | null
          ends_at: string
          expires_at: string | null
          id: string
          location_text: string | null
          location_type: Database["public"]["Enums"]["location_type"]
          meeting_url: string | null
          rescheduled_from_booking_id: string | null
          starts_at: string
          status: Database["public"]["Enums"]["booking_status"]
          student_id: string
          student_notes: string | null
          subject_id: string | null
          subject_name: string
          teaching_mode: Database["public"]["Enums"]["teaching_mode"]
          teaching_mode_id: string | null
          timezone: string
          total_price: number
          tutor_id: string
          tutor_notes: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          agreed_hourly_rate: number
          cancellation_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          completed_at?: string | null
          created_at?: string
          currency?: string
          duration_minutes: number
          education_level_id?: string | null
          ends_at: string
          expires_at?: string | null
          id?: string
          location_text?: string | null
          location_type?: Database["public"]["Enums"]["location_type"]
          meeting_url?: string | null
          rescheduled_from_booking_id?: string | null
          starts_at: string
          status?: Database["public"]["Enums"]["booking_status"]
          student_id: string
          student_notes?: string | null
          subject_id?: string | null
          subject_name: string
          teaching_mode: Database["public"]["Enums"]["teaching_mode"]
          teaching_mode_id?: string | null
          timezone?: string
          total_price: number
          tutor_id: string
          tutor_notes?: string | null
          updated_at?: string
        }
        Update: {
          accepted_at?: string | null
          agreed_hourly_rate?: number
          cancellation_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          completed_at?: string | null
          created_at?: string
          currency?: string
          duration_minutes?: number
          education_level_id?: string | null
          ends_at?: string
          expires_at?: string | null
          id?: string
          location_text?: string | null
          location_type?: Database["public"]["Enums"]["location_type"]
          meeting_url?: string | null
          rescheduled_from_booking_id?: string | null
          starts_at?: string
          status?: Database["public"]["Enums"]["booking_status"]
          student_id?: string
          student_notes?: string | null
          subject_id?: string | null
          subject_name?: string
          teaching_mode?: Database["public"]["Enums"]["teaching_mode"]
          teaching_mode_id?: string | null
          timezone?: string
          total_price?: number
          tutor_id?: string
          tutor_notes?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bookings_cancelled_by_fkey"
            columns: ["cancelled_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_education_level_id_fkey"
            columns: ["education_level_id"]
            isOneToOne: false
            referencedRelation: "education_levels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_rescheduled_from_booking_id_fkey"
            columns: ["rescheduled_from_booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_teaching_mode_id_fkey"
            columns: ["teaching_mode_id"]
            isOneToOne: false
            referencedRelation: "teaching_modes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_tutor_id_fkey"
            columns: ["tutor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      classrooms: {
        Row: {
          booking_id: string
          created_at: string
          ended_at: string | null
          id: string
          provider: string
          room_name: string | null
          room_url: string | null
          started_at: string | null
          status: Database["public"]["Enums"]["classroom_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          booking_id: string
          created_at?: string
          ended_at?: string | null
          id?: string
          provider?: string
          room_name?: string | null
          room_url?: string | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["classroom_status"]
          updated_at?: string
        }
        Update: {
          booking_id?: string
          created_at?: string
          ended_at?: string | null
          id?: string
          provider?: string
          room_name?: string | null
          room_url?: string | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["classroom_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "classrooms_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: true
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      content_reports: {
        Row: {
          created_at: string
          details: string | null
          id: string
          reason: string
          reporter_id: string
          resolution_note: string | null
          resolved_at: string | null
          resolved_by: string | null
          status: Database["public"]["Enums"]["report_status"]
          target_id: string
          target_type: Database["public"]["Enums"]["report_target_type"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          details?: string | null
          id?: string
          reason: string
          reporter_id: string
          resolution_note?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: Database["public"]["Enums"]["report_status"]
          target_id: string
          target_type: Database["public"]["Enums"]["report_target_type"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          details?: string | null
          id?: string
          reason?: string
          reporter_id?: string
          resolution_note?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: Database["public"]["Enums"]["report_status"]
          target_id?: string
          target_type?: Database["public"]["Enums"]["report_target_type"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "content_reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_reports_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      conversation_participants: {
        Row: {
          conversation_id: string
          joined_at: string
          last_read_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          conversation_id: string
          joined_at?: string
          last_read_at?: string | null
          user_id: string
        }
        Update: {
          conversation_id?: string
          joined_at?: string
          last_read_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversation_participants_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversation_participants_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      conversations: {
        Row: {
          booking_id: string | null
          created_at: string
          id: string
          last_message_at: string | null
          last_message_preview: string | null
          student_id: string
          tutor_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          booking_id?: string | null
          created_at?: string
          id?: string
          last_message_at?: string | null
          last_message_preview?: string | null
          student_id: string
          tutor_id: string
          updated_at?: string
        }
        Update: {
          booking_id?: string | null
          created_at?: string
          id?: string
          last_message_at?: string | null
          last_message_preview?: string | null
          student_id?: string
          tutor_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversations_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_tutor_id_fkey"
            columns: ["tutor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      education_levels: {
        Row: {
          id: string
          is_active: boolean
          name: string
          slug: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          id?: string
          is_active?: boolean
          name: string
          slug: string
          sort_order?: number
        }
        Update: {
          id?: string
          is_active?: boolean
          name?: string
          slug?: string
          sort_order?: number
        }
        Relationships: []
      }
      favourites: {
        Row: {
          created_at: string
          id: string
          student_id: string
          tutor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          student_id: string
          tutor_id: string
        }
        Update: {
          created_at?: string
          id?: string
          student_id?: string
          tutor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favourites_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "favourites_tutor_id_fkey"
            columns: ["tutor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      learning_materials: {
        Row: {
          booking_id: string | null
          created_at: string
          description: string | null
          file_name: string
          id: string
          material_type: Database["public"]["Enums"]["material_type"]
          mime_type: string
          size_bytes: number
          storage_path: string
          subject_id: string | null
          title: string
          tutor_id: string
          updated_at: string
          visibility: Database["public"]["Enums"]["material_visibility"]
        }
        ComputedFields: never
        Insert: {
          booking_id?: string | null
          created_at?: string
          description?: string | null
          file_name: string
          id?: string
          material_type: Database["public"]["Enums"]["material_type"]
          mime_type: string
          size_bytes: number
          storage_path: string
          subject_id?: string | null
          title: string
          tutor_id: string
          updated_at?: string
          visibility?: Database["public"]["Enums"]["material_visibility"]
        }
        Update: {
          booking_id?: string | null
          created_at?: string
          description?: string | null
          file_name?: string
          id?: string
          material_type?: Database["public"]["Enums"]["material_type"]
          mime_type?: string
          size_bytes?: number
          storage_path?: string
          subject_id?: string | null
          title?: string
          tutor_id?: string
          updated_at?: string
          visibility?: Database["public"]["Enums"]["material_visibility"]
        }
        Relationships: [
          {
            foreignKeyName: "learning_materials_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "learning_materials_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "learning_materials_tutor_id_fkey"
            columns: ["tutor_id"]
            isOneToOne: false
            referencedRelation: "tutor_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      messages: {
        Row: {
          attachment_mime: string | null
          attachment_name: string | null
          attachment_path: string | null
          attachment_size_bytes: number | null
          content: string | null
          conversation_id: string
          created_at: string
          deleted_at: string | null
          edited_at: string | null
          id: string
          message_type: Database["public"]["Enums"]["message_type"]
          read_at: string | null
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          attachment_mime?: string | null
          attachment_name?: string | null
          attachment_path?: string | null
          attachment_size_bytes?: number | null
          content?: string | null
          conversation_id: string
          created_at?: string
          deleted_at?: string | null
          edited_at?: string | null
          id?: string
          message_type?: Database["public"]["Enums"]["message_type"]
          read_at?: string | null
          sender_id: string
        }
        Update: {
          attachment_mime?: string | null
          attachment_name?: string | null
          attachment_path?: string | null
          attachment_size_bytes?: number | null
          content?: string | null
          conversation_id?: string
          created_at?: string
          deleted_at?: string | null
          edited_at?: string | null
          id?: string
          message_type?: Database["public"]["Enums"]["message_type"]
          read_at?: string | null
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          dedupe_key: string | null
          entity_id: string | null
          entity_type: string | null
          href: string | null
          id: string
          read_at: string | null
          title: string
          type: Database["public"]["Enums"]["notification_type"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          dedupe_key?: string | null
          entity_id?: string | null
          entity_type?: string | null
          href?: string | null
          id?: string
          read_at?: string | null
          title: string
          type: Database["public"]["Enums"]["notification_type"]
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          dedupe_key?: string | null
          entity_id?: string | null
          entity_type?: string | null
          href?: string | null
          id?: string
          read_at?: string | null
          title?: string
          type?: Database["public"]["Enums"]["notification_type"]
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
      platform_settings: {
        Row: {
          description: string | null
          is_public: boolean
          key: string
          updated_at: string
          updated_by: string | null
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          is_public?: boolean
          key: string
          updated_at?: string
          updated_by?: string | null
          value: NonNullable<Json>
        }
        Update: {
          description?: string | null
          is_public?: boolean
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "platform_settings_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_contacts: {
        Row: {
          alternate_email: string | null
          created_at: string
          phone: string | null
          phone_verified: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          alternate_email?: string | null
          created_at?: string
          phone?: string | null
          phone_verified?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          alternate_email?: string | null
          created_at?: string
          phone?: string | null
          phone_verified?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_contacts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          account_status: Database["public"]["Enums"]["account_status"]
          area: string | null
          avatar_url: string | null
          city: string | null
          created_at: string
          full_name: string
          id: string
          onboarding_completed_at: string | null
          preferred_language: string
          timezone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_status?: Database["public"]["Enums"]["account_status"]
          area?: string | null
          avatar_url?: string | null
          city?: string | null
          created_at?: string
          full_name: string
          id: string
          onboarding_completed_at?: string | null
          preferred_language?: string
          timezone?: string
          updated_at?: string
        }
        Update: {
          account_status?: Database["public"]["Enums"]["account_status"]
          area?: string | null
          avatar_url?: string | null
          city?: string | null
          created_at?: string
          full_name?: string
          id?: string
          onboarding_completed_at?: string | null
          preferred_language?: string
          timezone?: string
          updated_at?: string
        }
        Relationships: []
      }
      progress_records: {
        Row: {
          areas_for_improvement: string | null
          assessment_results: Json | null
          booking_id: string | null
          created_at: string
          homework: string | null
          id: string
          lesson_summary: string | null
          recorded_on: string
          strengths: string | null
          student_id: string
          subject_id: string | null
          topics_covered: string | null
          tutor_comments: string | null
          tutor_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          areas_for_improvement?: string | null
          assessment_results?: Json | null
          booking_id?: string | null
          created_at?: string
          homework?: string | null
          id?: string
          lesson_summary?: string | null
          recorded_on?: string
          strengths?: string | null
          student_id: string
          subject_id?: string | null
          topics_covered?: string | null
          tutor_comments?: string | null
          tutor_id: string
          updated_at?: string
        }
        Update: {
          areas_for_improvement?: string | null
          assessment_results?: Json | null
          booking_id?: string | null
          created_at?: string
          homework?: string | null
          id?: string
          lesson_summary?: string | null
          recorded_on?: string
          strengths?: string | null
          student_id?: string
          subject_id?: string | null
          topics_covered?: string | null
          tutor_comments?: string | null
          tutor_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "progress_records_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "progress_records_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "progress_records_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "progress_records_tutor_id_fkey"
            columns: ["tutor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      reviews: {
        Row: {
          booking_id: string
          created_at: string
          id: string
          is_featured: boolean
          moderated_at: string | null
          moderated_by: string | null
          moderation_status: Database["public"]["Enums"]["moderation_status"]
          rating: number
          review_text: string | null
          student_id: string
          tutor_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          booking_id: string
          created_at?: string
          id?: string
          is_featured?: boolean
          moderated_at?: string | null
          moderated_by?: string | null
          moderation_status?: Database["public"]["Enums"]["moderation_status"]
          rating: number
          review_text?: string | null
          student_id: string
          tutor_id: string
          updated_at?: string
        }
        Update: {
          booking_id?: string
          created_at?: string
          id?: string
          is_featured?: boolean
          moderated_at?: string | null
          moderated_by?: string | null
          moderation_status?: Database["public"]["Enums"]["moderation_status"]
          rating?: number
          review_text?: string | null
          student_id?: string
          tutor_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: true
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_moderated_by_fkey"
            columns: ["moderated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_tutor_id_fkey"
            columns: ["tutor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      student_materials: {
        Row: {
          id: string
          material_id: string
          shared_at: string
          shared_by: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          material_id: string
          shared_at?: string
          shared_by: string
          student_id: string
        }
        Update: {
          id?: string
          material_id?: string
          shared_at?: string
          shared_by?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_materials_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "learning_materials"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_materials_shared_by_fkey"
            columns: ["shared_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_materials_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      student_profiles: {
        Row: {
          created_at: string
          education_level_id: string | null
          learning_goals: string | null
          preferred_language: string | null
          school_name: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          education_level_id?: string | null
          learning_goals?: string | null
          preferred_language?: string | null
          school_name?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          education_level_id?: string | null
          learning_goals?: string | null
          preferred_language?: string | null
          school_name?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_profiles_education_level_id_fkey"
            columns: ["education_level_id"]
            isOneToOne: false
            referencedRelation: "education_levels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_profiles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      subject_categories: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          slug: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      subjects: {
        Row: {
          category_id: string | null
          created_at: string
          description: string | null
          icon: string | null
          id: string
          is_active: boolean
          name: string
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category_id?: string | null
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean
          name: string
          slug: string
          updated_at?: string
        }
        Update: {
          category_id?: string | null
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean
          name?: string
          slug?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subjects_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "subject_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      teaching_modes: {
        Row: {
          created_at: string
          currency: string
          default_duration_minutes: number
          duration_step_minutes: number
          external_meeting_allowed: boolean
          hourly_rate: number | null
          id: string
          is_enabled: boolean
          max_duration_minutes: number
          max_students_per_session: number
          max_travel_km: number | null
          min_duration_minutes: number
          mode: Database["public"]["Enums"]["teaching_mode"]
          online_description: string | null
          service_area_notes: string | null
          student_visits: boolean
          travel_available: boolean
          travel_fee: number
          tutor_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          currency?: string
          default_duration_minutes?: number
          duration_step_minutes?: number
          external_meeting_allowed?: boolean
          hourly_rate?: number | null
          id?: string
          is_enabled?: boolean
          max_duration_minutes?: number
          max_students_per_session?: number
          max_travel_km?: number | null
          min_duration_minutes?: number
          mode: Database["public"]["Enums"]["teaching_mode"]
          online_description?: string | null
          service_area_notes?: string | null
          student_visits?: boolean
          travel_available?: boolean
          travel_fee?: number
          tutor_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          currency?: string
          default_duration_minutes?: number
          duration_step_minutes?: number
          external_meeting_allowed?: boolean
          hourly_rate?: number | null
          id?: string
          is_enabled?: boolean
          max_duration_minutes?: number
          max_students_per_session?: number
          max_travel_km?: number | null
          min_duration_minutes?: number
          mode?: Database["public"]["Enums"]["teaching_mode"]
          online_description?: string | null
          service_area_notes?: string | null
          student_visits?: boolean
          travel_available?: boolean
          travel_fee?: number
          tutor_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "teaching_modes_tutor_id_fkey"
            columns: ["tutor_id"]
            isOneToOne: false
            referencedRelation: "tutor_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      tutor_availability: {
        Row: {
          created_at: string
          day_of_week: number
          end_time: string
          id: string
          is_active: boolean
          start_time: string
          teaching_mode_id: string
          timezone: string
          tutor_id: string
          updated_at: string
          valid_from: string | null
          valid_to: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          day_of_week: number
          end_time: string
          id?: string
          is_active?: boolean
          start_time: string
          teaching_mode_id: string
          timezone?: string
          tutor_id: string
          updated_at?: string
          valid_from?: string | null
          valid_to?: string | null
        }
        Update: {
          created_at?: string
          day_of_week?: number
          end_time?: string
          id?: string
          is_active?: boolean
          start_time?: string
          teaching_mode_id?: string
          timezone?: string
          tutor_id?: string
          updated_at?: string
          valid_from?: string | null
          valid_to?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tutor_availability_teaching_mode_id_fkey"
            columns: ["teaching_mode_id"]
            isOneToOne: false
            referencedRelation: "teaching_modes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tutor_availability_tutor_id_fkey"
            columns: ["tutor_id"]
            isOneToOne: false
            referencedRelation: "tutor_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      tutor_certificates: {
        Row: {
          created_at: string
          file_name: string
          id: string
          is_verified: boolean
          issued_at: string | null
          issuer: string | null
          mime_type: string
          qualification_id: string | null
          size_bytes: number
          storage_path: string
          title: string
          tutor_id: string
          verified_at: string | null
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          file_name: string
          id?: string
          is_verified?: boolean
          issued_at?: string | null
          issuer?: string | null
          mime_type: string
          qualification_id?: string | null
          size_bytes: number
          storage_path: string
          title: string
          tutor_id: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          created_at?: string
          file_name?: string
          id?: string
          is_verified?: boolean
          issued_at?: string | null
          issuer?: string | null
          mime_type?: string
          qualification_id?: string | null
          size_bytes?: number
          storage_path?: string
          title?: string
          tutor_id?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tutor_certificates_qualification_id_fkey"
            columns: ["qualification_id"]
            isOneToOne: false
            referencedRelation: "tutor_qualifications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tutor_certificates_tutor_id_fkey"
            columns: ["tutor_id"]
            isOneToOne: false
            referencedRelation: "tutor_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "tutor_certificates_verified_by_fkey"
            columns: ["verified_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      tutor_profiles: {
        Row: {
          bio: string | null
          created_at: string
          experience_years: number
          headline: string | null
          intro_video_url: string | null
          is_published: boolean
          profile_completion_pct: number
          teaching_methodology: string | null
          updated_at: string
          user_id: string
          verification_status: Database["public"]["Enums"]["verification_status"]
        }
        ComputedFields: never
        Insert: {
          bio?: string | null
          created_at?: string
          experience_years?: number
          headline?: string | null
          intro_video_url?: string | null
          is_published?: boolean
          profile_completion_pct?: number
          teaching_methodology?: string | null
          updated_at?: string
          user_id: string
          verification_status?: Database["public"]["Enums"]["verification_status"]
        }
        Update: {
          bio?: string | null
          created_at?: string
          experience_years?: number
          headline?: string | null
          intro_video_url?: string | null
          is_published?: boolean
          profile_completion_pct?: number
          teaching_methodology?: string | null
          updated_at?: string
          user_id?: string
          verification_status?: Database["public"]["Enums"]["verification_status"]
        }
        Relationships: [
          {
            foreignKeyName: "tutor_profiles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      tutor_qualifications: {
        Row: {
          created_at: string
          description: string | null
          end_year: number | null
          field_of_study: string | null
          id: string
          institution: string
          qualification: string
          sort_order: number
          start_year: number | null
          tutor_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          end_year?: number | null
          field_of_study?: string | null
          id?: string
          institution: string
          qualification: string
          sort_order?: number
          start_year?: number | null
          tutor_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          end_year?: number | null
          field_of_study?: string | null
          id?: string
          institution?: string
          qualification?: string
          sort_order?: number
          start_year?: number | null
          tutor_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tutor_qualifications_tutor_id_fkey"
            columns: ["tutor_id"]
            isOneToOne: false
            referencedRelation: "tutor_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      tutor_service_areas: {
        Row: {
          area: string | null
          city: string
          created_at: string
          id: string
          is_active: boolean
          radius_km: number | null
          teaching_mode_id: string
          travel_fee: number
          tutor_id: string
        }
        ComputedFields: never
        Insert: {
          area?: string | null
          city: string
          created_at?: string
          id?: string
          is_active?: boolean
          radius_km?: number | null
          teaching_mode_id: string
          travel_fee?: number
          tutor_id: string
        }
        Update: {
          area?: string | null
          city?: string
          created_at?: string
          id?: string
          is_active?: boolean
          radius_km?: number | null
          teaching_mode_id?: string
          travel_fee?: number
          tutor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tutor_service_areas_teaching_mode_id_fkey"
            columns: ["teaching_mode_id"]
            isOneToOne: false
            referencedRelation: "teaching_modes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tutor_service_areas_tutor_id_fkey"
            columns: ["tutor_id"]
            isOneToOne: false
            referencedRelation: "tutor_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      tutor_stats: {
        Row: {
          average_rating: number
          completed_sessions: number
          review_count: number
          total_students: number
          tutor_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          average_rating?: number
          completed_sessions?: number
          review_count?: number
          total_students?: number
          tutor_id: string
          updated_at?: string
        }
        Update: {
          average_rating?: number
          completed_sessions?: number
          review_count?: number
          total_students?: number
          tutor_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tutor_stats_tutor_id_fkey"
            columns: ["tutor_id"]
            isOneToOne: true
            referencedRelation: "tutor_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      tutor_subject_levels: {
        Row: {
          education_level_id: string
          tutor_subject_id: string
        }
        ComputedFields: never
        Insert: {
          education_level_id: string
          tutor_subject_id: string
        }
        Update: {
          education_level_id?: string
          tutor_subject_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tutor_subject_levels_education_level_id_fkey"
            columns: ["education_level_id"]
            isOneToOne: false
            referencedRelation: "education_levels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tutor_subject_levels_tutor_subject_id_fkey"
            columns: ["tutor_subject_id"]
            isOneToOne: false
            referencedRelation: "tutor_subjects"
            referencedColumns: ["id"]
          },
        ]
      }
      tutor_subjects: {
        Row: {
          created_at: string
          id: string
          subject_id: string
          tutor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          subject_id: string
          tutor_id: string
        }
        Update: {
          created_at?: string
          id?: string
          subject_id?: string
          tutor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tutor_subjects_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tutor_subjects_tutor_id_fkey"
            columns: ["tutor_id"]
            isOneToOne: false
            referencedRelation: "tutor_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      tutor_unavailability: {
        Row: {
          created_at: string
          ends_at: string
          id: string
          reason: string | null
          starts_at: string
          teaching_mode_id: string | null
          tutor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          ends_at: string
          id?: string
          reason?: string | null
          starts_at: string
          teaching_mode_id?: string | null
          tutor_id: string
        }
        Update: {
          created_at?: string
          ends_at?: string
          id?: string
          reason?: string | null
          starts_at?: string
          teaching_mode_id?: string | null
          tutor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tutor_unavailability_teaching_mode_id_fkey"
            columns: ["teaching_mode_id"]
            isOneToOne: false
            referencedRelation: "teaching_modes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tutor_unavailability_tutor_id_fkey"
            columns: ["tutor_id"]
            isOneToOne: false
            referencedRelation: "tutor_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      tutor_verification: {
        Row: {
          admin_notes: string | null
          rejection_reason: string | null
          submitted_at: string | null
          tutor_id: string
          updated_at: string
          verified_at: string | null
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          rejection_reason?: string | null
          submitted_at?: string | null
          tutor_id: string
          updated_at?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          admin_notes?: string | null
          rejection_reason?: string | null
          submitted_at?: string | null
          tutor_id?: string
          updated_at?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tutor_verification_tutor_id_fkey"
            columns: ["tutor_id"]
            isOneToOne: true
            referencedRelation: "tutor_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "tutor_verification_verified_by_fkey"
            columns: ["verified_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          granted_at: string
          granted_by: string | null
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          granted_at?: string
          granted_by?: string | null
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          granted_at?: string
          granted_by?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_granted_by_fkey"
            columns: ["granted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_roles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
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
      admin_dashboard_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_list_audit: {
        Args: { p_page?: number; p_page_size?: number }
        Returns: {
          action: string
          actor_id: string
          actor_name: string
          created_at: string
          id: string
          metadata: Json
          target_id: string
          target_type: string
          total_count: number
        }[]
      }
      admin_list_bookings: {
        Args: {
          p_page?: number
          p_page_size?: number
          p_search?: string
          p_status?: string
        }
        Returns: {
          created_at: string
          currency: string
          ends_at: string
          id: string
          starts_at: string
          status: Database["public"]["Enums"]["booking_status"]
          student_id: string
          student_name: string
          subject_name: string
          teaching_mode: Database["public"]["Enums"]["teaching_mode"]
          total_count: number
          total_price: number
          tutor_id: string
          tutor_name: string
        }[]
      }
      admin_list_reports: {
        Args: { p_page?: number; p_page_size?: number; p_status?: string }
        Returns: {
          created_at: string
          details: string
          id: string
          reason: string
          reporter_id: string
          reporter_name: string
          resolution_note: string
          resolved_at: string
          resolved_by: string
          status: Database["public"]["Enums"]["report_status"]
          target_id: string
          target_type: Database["public"]["Enums"]["report_target_type"]
          total_count: number
        }[]
      }
      admin_list_reviews: {
        Args: { p_page?: number; p_page_size?: number; p_status?: string }
        Returns: {
          booking_id: string
          created_at: string
          id: string
          is_featured: boolean
          moderation_status: Database["public"]["Enums"]["moderation_status"]
          rating: number
          review_text: string
          student_id: string
          student_name: string
          total_count: number
          tutor_id: string
          tutor_name: string
        }[]
      }
      admin_list_settings: {
        Args: Record<PropertyKey, never>
        Returns: {
          description: string
          is_public: boolean
          key: string
          updated_at: string
          updated_by: string
          value: Json
        }[]
      }
      admin_list_subjects: {
        Args: { p_page?: number; p_page_size?: number; p_search?: string }
        Returns: {
          category_id: string
          category_name: string
          description: string
          id: string
          is_active: boolean
          name: string
          slug: string
          total_count: number
          tutor_count: number
        }[]
      }
      admin_get_tutor_verification_detail: {
        Args: { p_tutor_id: string }
        Returns: Json
      }
      admin_list_tutor_verifications: {
        Args: {
          p_page?: number
          p_page_size?: number
          p_search?: string
          p_status?: string
        }
        Returns: {
          area: string
          avatar_url: string
          city: string
          experience_years: number
          full_name: string
          headline: string
          is_published: boolean
          profile_completion_pct: number
          qualification_count: number
          rejection_reason: string
          submitted_at: string
          total_count: number
          tutor_id: string
          verification_status: Database["public"]["Enums"]["verification_status"]
          verified_at: string
          verified_certificate_count: number
        }[]
      }
      admin_list_users: {
        Args: {
          p_page?: number
          p_page_size?: number
          p_role?: string
          p_search?: string
          p_status?: string
        }
        Returns: {
          account_status: Database["public"]["Enums"]["account_status"]
          city: string
          created_at: string
          email: string
          full_name: string
          onboarding_completed_at: string
          role: Database["public"]["Enums"]["app_role"]
          total_count: number
          tutor_verification_status: Database["public"]["Enums"]["verification_status"]
          user_id: string
        }[]
      }
      admin_moderate_review: {
        Args: { p_is_featured?: boolean; p_review_id: string; p_status: string }
        Returns: Database["public"]["Enums"]["moderation_status"]
      }
      admin_resolve_report: {
        Args: { p_note?: string; p_report_id: string; p_status: string }
        Returns: Database["public"]["Enums"]["report_status"]
      }
      admin_review_tutor: {
        Args: { p_decision: string; p_reason?: string; p_tutor_id: string }
        Returns: Database["public"]["Enums"]["verification_status"]
      }
      admin_save_subject: {
        Args: {
          p_category_id: string
          p_description?: string
          p_id: string
          p_is_active?: boolean
          p_name: string
          p_slug: string
        }
        Returns: string
      }
      admin_set_certificate_verification: {
        Args: { p_certificate_id: string; p_verified: boolean }
        Returns: boolean
      }
      admin_set_user_role: {
        Args: { p_role: string; p_user_id: string }
        Returns: Database["public"]["Enums"]["app_role"]
      }
      admin_set_user_status: {
        Args: { p_reason?: string; p_status: string; p_user_id: string }
        Returns: Database["public"]["Enums"]["account_status"]
      }
      admin_update_setting: {
        Args: {
          p_description?: string
          p_is_public: boolean
          p_key: string
          p_value: Json
        }
        Returns: Json
      }
      cancel_booking: {
        Args: { p_booking_id: string; p_reason?: string }
        Returns: Database["public"]["Enums"]["booking_status"]
      }
      complete_booking: {
        Args: { p_booking_id: string }
        Returns: Database["public"]["Enums"]["booking_status"]
      }
      complete_student_onboarding: {
        Args: { p_education_level_id: string; p_learning_goals?: string }
        Returns: undefined
      }
      complete_tutor_onboarding: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      create_booking: {
        Args: {
          p_duration_minutes: number
          p_education_level_id: string
          p_location_text?: string
          p_location_type?: Database["public"]["Enums"]["location_type"]
          p_starts_at: string
          p_student_notes?: string
          p_subject_id: string
          p_teaching_mode_id: string
          p_tutor_id: string
        }
        Returns: string
      }
      create_jitsi_room: {
        Args: { p_booking_id: string }
        Returns: {
          booking_id: string
          created_at: string
          ended_at: string | null
          id: string
          provider: string
          room_name: string | null
          room_url: string | null
          started_at: string | null
          status: Database["public"]["Enums"]["classroom_status"]
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "classrooms"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_report: {
        Args: {
          p_details?: string
          p_reason: string
          p_target_id: string
          p_target_type: string
        }
        Returns: string
      }
      end_classroom: {
        Args: { p_booking_id: string }
        Returns: Database["public"]["Enums"]["classroom_status"]
      }
      expire_pending_bookings: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      get_conversation_list: {
        Args: Record<PropertyKey, never>
        Returns: {
          booking_id: string
          conversation_id: string
          counterpart_avatar_url: string
          counterpart_id: string
          counterpart_name: string
          last_message_at: string
          last_message_preview: string
          student_id: string
          tutor_id: string
          unread_count: number
        }[]
      }
      get_or_create_conversation: {
        Args: { p_booking_id?: string; p_tutor_id: string }
        Returns: string
      }
      get_student_dashboard: { Args: Record<PropertyKey, never>; Returns: Json }
      get_tutor_busy_slots: {
        Args: { p_from: string; p_to: string; p_tutor_id: string }
        Returns: {
          ends_at: string
          starts_at: string
        }[]
      }
      get_tutor_dashboard: { Args: Record<PropertyKey, never>; Returns: Json }
      get_tutor_profile: { Args: { p_tutor_id: string }; Returns: Json }
      get_tutor_review_records: {
        Args: { p_tutor_id: string }
        Returns: {
          id: string
          booking_id: string
          student_id: string
          tutor_id: string
          rating: number
          review_text: string | null
          moderation_status: Database['public']['Enums']['moderation_status']
          is_featured: boolean
          created_at: string
          student_name: string
          student_avatar_url: string | null
        }[]
      }
      get_tutor_reviews: {
        Args: { p_page?: number; p_page_size?: number; p_tutor_id: string }
        Returns: {
          created_at: string
          rating: number
          review_id: string
          review_text: string
          student_name: string
          total_count: number
        }[]
      }
      get_unread_message_count: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      mark_all_notifications_read: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      mark_conversation_read: {
        Args: { p_conversation_id: string }
        Returns: undefined
      }
      mark_notification_read: {
        Args: { p_notification_id: string }
        Returns: undefined
      }
      publish_tutor_profile: {
        Args: { p_is_published: boolean }
        Returns: boolean
      }
      reschedule_booking: {
        Args: {
          p_booking_id: string
          p_proposed_duration_minutes: number
          p_proposed_starts_at: string
          p_reason?: string
        }
        Returns: string
      }
      respond_to_booking: {
        Args: { p_action: string; p_booking_id: string; p_reason?: string }
        Returns: Database["public"]["Enums"]["booking_status"]
      }
      respond_to_reschedule: {
        Args: { p_action: string; p_request_id: string }
        Returns: Database["public"]["Enums"]["reschedule_status"]
      }
      search_tutors: {
        Args: {
          p_city?: string
          p_day_of_week?: number
          p_education_level_id?: string
          p_max_price?: number
          p_min_experience?: number
          p_min_price?: number
          p_min_rating?: number
          p_mode?: Database["public"]["Enums"]["teaching_mode"]
          p_page?: number
          p_page_size?: number
          p_query?: string
          p_sort?: string
          p_subject_id?: string
          p_tutor_ids?: string[]
        }
        Returns: {
          area: string
          available_days: number[]
          avatar_url: string
          average_rating: number
          city: string
          completed_sessions: number
          currency: string
          experience_years: number
          full_name: string
          headline: string
          in_person_rate: number
          levels: string[]
          modes: string[]
          online_rate: number
          profile_created_at: string
          review_count: number
          subjects: string[]
          total_count: number
          tutor_id: string
        }[]
      }
      set_classroom_link: {
        Args: { p_booking_id: string; p_room_url: string }
        Returns: {
          booking_id: string
          created_at: string
          ended_at: string | null
          id: string
          provider: string
          room_name: string | null
          room_url: string | null
          started_at: string | null
          status: Database["public"]["Enums"]["classroom_status"]
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "classrooms"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      start_classroom: {
        Args: { p_booking_id: string }
        Returns: Database["public"]["Enums"]["classroom_status"]
      }
      submit_review: {
        Args: { p_booking_id: string; p_rating: number; p_review_text?: string }
        Returns: string
      }
      submit_tutor_verification: {
        Args: Record<PropertyKey, never>
        Returns: Database["public"]["Enums"]["verification_status"]
      }
      sync_upcoming_session_notifications: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
    }
    Enums: {
      account_status: "active" | "suspended" | "deleted"
      app_role: "student" | "tutor" | "admin"
      assignment_status: "draft" | "published" | "closed"
      booking_event_type:
        | "created"
        | "accepted"
        | "rejected"
        | "cancelled"
        | "rescheduled"
        | "completed"
        | "expired"
      booking_participant_role: "student" | "tutor" | "admin"
      booking_status:
        | "pending"
        | "accepted"
        | "rejected"
        | "cancelled"
        | "completed"
        | "rescheduled"
      classroom_status: "scheduled" | "live" | "ended" | "cancelled"
      location_type: "online" | "student_place" | "tutor_place" | "external"
      material_type: "pdf" | "note" | "presentation" | "assignment" | "other"
      material_visibility: "private" | "students" | "specific"
      message_type: "text" | "image" | "file" | "system"
      moderation_status: "visible" | "hidden" | "flagged"
      notification_type:
        | "booking_request"
        | "booking_accepted"
        | "booking_rejected"
        | "booking_cancelled"
        | "booking_rescheduled"
        | "booking_completed"
        | "new_message"
        | "upcoming_session"
        | "new_review"
        | "review_moderated"
        | "account_status"
        | "system"
      report_status: "open" | "reviewing" | "resolved" | "dismissed"
      report_target_type: "user" | "review" | "booking" | "message" | "profile"
      reschedule_status: "pending" | "accepted" | "rejected" | "cancelled"
      submission_status: "submitted" | "graded" | "returned"
      teaching_mode: "online" | "in_person"
      verification_status: "draft" | "pending" | "verified" | "rejected"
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
      account_status: ["active", "suspended", "deleted"],
      app_role: ["student", "tutor", "admin"],
      assignment_status: ["draft", "published", "closed"],
      booking_event_type: [
        "created",
        "accepted",
        "rejected",
        "cancelled",
        "rescheduled",
        "completed",
        "expired",
      ],
      booking_participant_role: ["student", "tutor", "admin"],
      booking_status: [
        "pending",
        "accepted",
        "rejected",
        "cancelled",
        "completed",
        "rescheduled",
      ],
      classroom_status: ["scheduled", "live", "ended", "cancelled"],
      location_type: ["online", "student_place", "tutor_place", "external"],
      material_type: ["pdf", "note", "presentation", "assignment", "other"],
      material_visibility: ["private", "students", "specific"],
      message_type: ["text", "image", "file", "system"],
      moderation_status: ["visible", "hidden", "flagged"],
      notification_type: [
        "booking_request",
        "booking_accepted",
        "booking_rejected",
        "booking_cancelled",
        "booking_rescheduled",
        "booking_completed",
        "new_message",
        "upcoming_session",
        "new_review",
        "review_moderated",
        "account_status",
        "system",
      ],
      report_status: ["open", "reviewing", "resolved", "dismissed"],
      report_target_type: ["user", "review", "booking", "message", "profile"],
      reschedule_status: ["pending", "accepted", "rejected", "cancelled"],
      submission_status: ["submitted", "graded", "returned"],
      teaching_mode: ["online", "in_person"],
      verification_status: ["draft", "pending", "verified", "rejected"],
    },
  },
} as const
