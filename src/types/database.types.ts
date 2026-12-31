
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "bills": {
                  Row: {
                    "bill_id": string,"code": string,"created_at": string,"discount_amount": number | null,"discount_cap": number | null,"discount_percentage": number | null,"name": string,"organizer_id": string | null,"payer_id": string | null,"share_token": string,"tip_percentage": number
                  }
                  ComputedFields: never
                  Insert: {
                    "bill_id"?: string,"code"?: string,"created_at"?: string,"discount_amount"?: number | null,"discount_cap"?: number | null,"discount_percentage"?: number | null,"name": string,"organizer_id"?: string | null,"payer_id"?: string | null,"share_token"?: string,"tip_percentage"?: number
                  }
                  Update: {
                    "bill_id"?: string,"code"?: string,"created_at"?: string,"discount_amount"?: number | null,"discount_cap"?: number | null,"discount_percentage"?: number | null,"name"?: string,"organizer_id"?: string | null,"payer_id"?: string | null,"share_token"?: string,"tip_percentage"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "bills_payer_id_fkey"
      columns: ["bill_id","payer_id"]
isOneToOne: false
      referencedRelation: "participants"
      referencedColumns: ["bill_id","participant_id"]
    }
                  ]
                },"item_participants": {
                  Row: {
                    "item_id": string,"participant_id": string,"portions": (number)[] | null,"units": number
                  }
                  ComputedFields: never
                  Insert: {
                    "item_id": string,"participant_id": string,"portions"?: (number)[] | null,"units"?: number
                  }
                  Update: {
                    "item_id"?: string,"participant_id"?: string,"portions"?: (number)[] | null,"units"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "item_participants_item_id_fkey"
      columns: ["item_id"]
isOneToOne: false
      referencedRelation: "items"
      referencedColumns: ["item_id"]
    },{
      foreignKeyName: "item_participants_participant_id_fkey"
      columns: ["participant_id"]
isOneToOne: false
      referencedRelation: "participants"
      referencedColumns: ["participant_id"]
    }
                  ]
                },"items": {
                  Row: {
                    "bill_id": string,"created_at": string,"discount_amount": number | null,"discount_percentage": number | null,"item_id": string,"name": string,"price": number,"quantity": number,"split": string
                  }
                  ComputedFields: never
                  Insert: {
                    "bill_id": string,"created_at"?: string,"discount_amount"?: number | null,"discount_percentage"?: number | null,"item_id"?: string,"name": string,"price"?: number,"quantity"?: number,"split"?: string
                  }
                  Update: {
                    "bill_id"?: string,"created_at"?: string,"discount_amount"?: number | null,"discount_percentage"?: number | null,"item_id"?: string,"name"?: string,"price"?: number,"quantity"?: number,"split"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "items_bill_id_fkey"
      columns: ["bill_id"]
isOneToOne: false
      referencedRelation: "bills"
      referencedColumns: ["bill_id"]
    }
                  ]
                },"participants": {
                  Row: {
                    "bill_id": string,"created_at": string,"name": string,"participant_id": string,"payment_link": string | null,"settled_amount": number | null,"transfer_account_number": string | null,"transfer_account_type": string | null,"transfer_bank": string | null,"transfer_email": string | null,"transfer_name": string | null,"transfer_rut": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "bill_id": string,"created_at"?: string,"name": string,"participant_id"?: string,"payment_link"?: string | null,"settled_amount"?: number | null,"transfer_account_number"?: string | null,"transfer_account_type"?: string | null,"transfer_bank"?: string | null,"transfer_email"?: string | null,"transfer_name"?: string | null,"transfer_rut"?: string | null
                  }
                  Update: {
                    "bill_id"?: string,"created_at"?: string,"name"?: string,"participant_id"?: string,"payment_link"?: string | null,"settled_amount"?: number | null,"transfer_account_number"?: string | null,"transfer_account_type"?: string | null,"transfer_bank"?: string | null,"transfer_email"?: string | null,"transfer_name"?: string | null,"transfer_rut"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "participants_bill_id_fkey"
      columns: ["bill_id"]
isOneToOne: false
      referencedRelation: "bills"
      referencedColumns: ["bill_id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "new_bill_code":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"set_item_participants":
{ Args: { "item": string,"participant_ids": (string)[],"portions"?: Json,"split"?: string,"units": (number)[] }; Returns: undefined
                           },
"view_bill":
{ Args: { "token": string }; Returns: Json
                           },
"view_bill_by_code":
{ Args: { "bill_code": string }; Returns: Json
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

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
