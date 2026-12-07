// Types de la base Supabase, GÉNÉRÉS par : npx supabase gen types --remote > apps/mobile/src/supabase/types-base.ts
// Ne pas modifier à la main : relancer la commande après chaque migration.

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
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      catalogue_themes: {
        Row: {
          id: string
        }
        ComputedFields: never
        Insert: {
          id: string
        }
        Update: {
          id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar: string
          created_at: string
          id: string
          pays: string | null
          pseudo: string
          region: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar?: string
          created_at?: string
          id: string
          pays?: string | null
          pseudo: string
          region?: string | null
          updated_at?: string
        }
        Update: {
          avatar?: string
          created_at?: string
          id?: string
          pays?: string | null
          pseudo?: string
          region?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      solo_games: {
        Row: {
          artistes_trouves: number
          duree_ecoute_s: number
          id: string
          jouee_le: string
          nombre_manches: number
          recue_le: string
          score: number
          temps_moyen_titre_ms: number | null
          theme: string
          titres_trouves: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          artistes_trouves: number
          duree_ecoute_s: number
          id: string
          jouee_le: string
          nombre_manches: number
          recue_le?: string
          score: number
          temps_moyen_titre_ms?: number | null
          theme: string
          titres_trouves: number
          user_id: string
        }
        Update: {
          artistes_trouves?: number
          duree_ecoute_s?: number
          id?: string
          jouee_le?: string
          nombre_manches?: number
          recue_le?: string
          score?: number
          temps_moyen_titre_ms?: number | null
          theme?: string
          titres_trouves?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "solo_games_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      solo_rounds: {
        Row: {
          artiste_juste: boolean | null
          deezer_id: number
          game_id: string
          numero: number
          points_artiste: number
          points_titre: number
          temps_artiste_ms: number | null
          temps_titre_ms: number | null
          titre_juste: boolean | null
        }
        ComputedFields: never
        Insert: {
          artiste_juste?: boolean | null
          deezer_id: number
          game_id: string
          numero: number
          points_artiste: number
          points_titre: number
          temps_artiste_ms?: number | null
          temps_titre_ms?: number | null
          titre_juste?: boolean | null
        }
        Update: {
          artiste_juste?: boolean | null
          deezer_id?: number
          game_id?: string
          numero?: number
          points_artiste?: number
          points_titre?: number
          temps_artiste_ms?: number | null
          temps_titre_ms?: number | null
          titre_juste?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "solo_rounds_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "solo_games"
            referencedColumns: ["id"]
          },
        ]
      }
      tracks: {
        Row: {
          actif: boolean
          annee: number | null
          artiste: string
          created_at: string
          deezer_id: number
          themes: string[]
          titre: string
          updated_at: string
          youtube_id: string | null
        }
        ComputedFields: never
        Insert: {
          actif?: boolean
          annee?: number | null
          artiste: string
          created_at?: string
          deezer_id: number
          themes?: string[]
          titre: string
          updated_at?: string
          youtube_id?: string | null
        }
        Update: {
          actif?: boolean
          annee?: number | null
          artiste?: string
          created_at?: string
          deezer_id?: number
          themes?: string[]
          titre?: string
          updated_at?: string
          youtube_id?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      appartient_au_theme: {
        Args: { p_annee: number; p_theme: string; p_themes: string[] }
        Returns: boolean
      }
      enregistrer_partie_solo: { Args: { partie: Json }; Returns: undefined }
      mes_stats_solo: { Args: Record<PropertyKey, never>; Returns: Json }
      morceaux_du_theme: {
        Args: { p_theme: string }
        Returns: {
          actif: boolean
          annee: number | null
          artiste: string
          created_at: string
          deezer_id: number
          themes: string[]
          titre: string
          updated_at: string
          youtube_id: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "tracks"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      pseudo_provisoire: { Args: Record<PropertyKey, never>; Returns: string }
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const
