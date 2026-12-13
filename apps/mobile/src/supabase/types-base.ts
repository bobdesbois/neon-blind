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
      room_answers: {
        Row: {
          artiste_choix: string | null
          artiste_juste: boolean | null
          numero: number
          points_artiste: number
          points_titre: number
          repondu_le: string
          room_id: string
          temps_artiste_ms: number | null
          temps_titre_ms: number
          titre_choix: string
          titre_juste: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          artiste_choix?: string | null
          artiste_juste?: boolean | null
          numero: number
          points_artiste?: number
          points_titre: number
          repondu_le?: string
          room_id: string
          temps_artiste_ms?: number | null
          temps_titre_ms: number
          titre_choix: string
          titre_juste: boolean
          user_id: string
        }
        Update: {
          artiste_choix?: string | null
          artiste_juste?: boolean | null
          numero?: number
          points_artiste?: number
          points_titre?: number
          repondu_le?: string
          room_id?: string
          temps_artiste_ms?: number | null
          temps_titre_ms?: number
          titre_choix?: string
          titre_juste?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "room_answers_room_id_numero_fkey"
            columns: ["room_id", "numero"]
            isOneToOne: false
            referencedRelation: "room_rounds"
            referencedColumns: ["room_id", "numero"]
          },
        ]
      }
      room_players: {
        Row: {
          avatar: string
          pseudo: string
          rejoint_le: string
          room_id: string
          user_id: string
          vu_le: string
        }
        ComputedFields: never
        Insert: {
          avatar: string
          pseudo: string
          rejoint_le?: string
          room_id: string
          user_id: string
          vu_le?: string
        }
        Update: {
          avatar?: string
          pseudo?: string
          rejoint_le?: string
          room_id?: string
          user_id?: string
          vu_le?: string
        }
        Relationships: [
          {
            foreignKeyName: "room_players_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      room_rounds: {
        Row: {
          choix_artistes: string[] | null
          choix_titres: string[]
          debut_le: string
          deezer_id: number
          fin_ecoute_le: string
          numero: number
          room_id: string
        }
        ComputedFields: never
        Insert: {
          choix_artistes?: string[] | null
          choix_titres: string[]
          debut_le: string
          deezer_id: number
          fin_ecoute_le: string
          numero: number
          room_id: string
        }
        Update: {
          choix_artistes?: string[] | null
          choix_titres?: string[]
          debut_le?: string
          deezer_id?: number
          fin_ecoute_le?: string
          numero?: number
          room_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "room_rounds_deezer_id_fkey"
            columns: ["deezer_id"]
            isOneToOne: false
            referencedRelation: "tracks"
            referencedColumns: ["deezer_id"]
          },
          {
            foreignKeyName: "room_rounds_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      rooms: {
        Row: {
          code: string
          createur: string
          cree_le: string
          demarre_le: string | null
          depart_prevu_le: string | null
          duree_ecoute_s: number
          id: string
          nombre_manches: number
          prive: boolean
          revanche: string | null
          revanche_par: string | null
          statut: string
          theme: string
        }
        ComputedFields: never
        Insert: {
          code: string
          createur: string
          cree_le?: string
          demarre_le?: string | null
          depart_prevu_le?: string | null
          duree_ecoute_s: number
          id?: string
          nombre_manches: number
          prive: boolean
          revanche?: string | null
          revanche_par?: string | null
          statut?: string
          theme: string
        }
        Update: {
          code?: string
          createur?: string
          cree_le?: string
          demarre_le?: string | null
          depart_prevu_le?: string | null
          duree_ecoute_s?: number
          id?: string
          nombre_manches?: number
          prive?: boolean
          revanche?: string | null
          revanche_par?: string | null
          statut?: string
          theme?: string
        }
        Relationships: [
          {
            foreignKeyName: "rooms_revanche_fkey"
            columns: ["revanche"]
            isOneToOne: false
            referencedRelation: "rooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rooms_theme_fkey"
            columns: ["theme"]
            isOneToOne: false
            referencedRelation: "catalogue_themes"
            referencedColumns: ["id"]
          },
        ]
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
      classement_salon: {
        Args: { p_numero: number; p_room: string }
        Returns: Json
      }
      code_salon_libre: { Args: Record<PropertyKey, never>; Returns: string }
      creer_salon_prive: {
        Args: {
          p_duree_ecoute_s: number
          p_nombre_manches: number
          p_theme: string
        }
        Returns: string
      }
      deezer_id_pour_extrait: {
        Args: { p_numero: number; p_room: string; p_user: string }
        Returns: number
      }
      demarrer_salon: { Args: { p_room: string }; Returns: undefined }
      enregistrer_partie_solo: { Args: { partie: Json }; Returns: undefined }
      entrer_dans_salon: { Args: { p_room: string }; Returns: undefined }
      est_membre_salon: { Args: { p_room: string }; Returns: boolean }
      etat_salon: { Args: { p_room: string }; Returns: Json }
      heure_serveur: { Args: Record<PropertyKey, never>; Returns: string }
      lancer_salon: { Args: { p_room: string }; Returns: boolean }
      ma_partie_en_cours: { Args: Record<PropertyKey, never>; Returns: Json }
      manches_salon: { Args: { p_room: string }; Returns: Json }
      membre_du_canal: { Args: { p_canal: string }; Returns: boolean }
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
      nettoyer_salons: { Args: Record<PropertyKey, never>; Returns: undefined }
      points_rapidite: {
        Args: {
          p_base: number
          p_bonus: number
          p_duree_ms: number
          p_temps_ms: number
        }
        Returns: number
      }
      pseudo_provisoire: { Args: Record<PropertyKey, never>; Returns: string }
      quitter_autres_salons: {
        Args: { p_sauf: string; p_user: string }
        Returns: undefined
      }
      quitter_salon: { Args: { p_room: string }; Returns: undefined }
      rejoindre_partie_rapide: { Args: { p_theme: string }; Returns: string }
      rejoindre_salon: { Args: { p_code: string }; Returns: string }
      rejouer_salon: { Args: { p_room: string }; Returns: string }
      repondre_artiste: {
        Args: {
          p_choix: string
          p_numero: number
          p_room: string
          p_temps_ms: number
        }
        Returns: Json
      }
      repondre_titre: {
        Args: {
          p_choix: string
          p_numero: number
          p_room: string
          p_temps_ms: number
        }
        Returns: Json
      }
      resultats_salon: { Args: { p_room: string }; Returns: Json }
      retirer_absents: { Args: { p_theme: string }; Returns: undefined }
      retirer_du_salon: {
        Args: { p_room: string; p_user: string }
        Returns: undefined
      }
      revelation_manche: {
        Args: { p_numero: number; p_room: string }
        Returns: Json
      }
      signaler_presence: { Args: { p_room: string }; Returns: boolean }
      temps_reponse_retenu: {
        Args: {
          p_manche: Omit<
            Database["public"]["Tables"]["room_rounds"]["Row"],
            Database["public"]["Tables"]["room_rounds"]["ComputedFields"]
          >
          p_temps_telephone_ms: number
        }
        Returns: number
      }
      terminer_salon: { Args: { p_room: string }; Returns: boolean }
      theme_jouable: { Args: { p_theme: string }; Returns: boolean }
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
