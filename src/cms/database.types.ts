
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "about_sections": {
                  Row: {
                    "biography": string | null,"career_objectives": string | null,"heading": string | null,"heading_highlight": string | null,"highlights": string | null,"id": boolean,"image_media_id": string | null,"subtitle": string | null,"summary": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "biography"?: string | null,"career_objectives"?: string | null,"heading"?: string | null,"heading_highlight"?: string | null,"highlights"?: string | null,"id"?: boolean,"image_media_id"?: string | null,"subtitle"?: string | null,"summary"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "biography"?: string | null,"career_objectives"?: string | null,"heading"?: string | null,"heading_highlight"?: string | null,"highlights"?: string | null,"id"?: boolean,"image_media_id"?: string | null,"subtitle"?: string | null,"summary"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "about_sections_image_media_id_fkey"
      columns: ["image_media_id"]
isOneToOne: false
      referencedRelation: "media_assets"
      referencedColumns: ["id"]
    }
                  ]
                },"achievements": {
                  Row: {
                    "created_at": string,"icon": string | null,"id": string,"label": string,"sort_order": number,"updated_at": string,"value": string,"visible": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"icon"?: string | null,"id"?: string,"label": string,"sort_order"?: number,"updated_at"?: string,"value": string,"visible"?: boolean
                  }
                  Update: {
                    "created_at"?: string,"icon"?: string | null,"id"?: string,"label"?: string,"sort_order"?: number,"updated_at"?: string,"value"?: string,"visible"?: boolean
                  }
                  Relationships: [
                    
                  ]
                },"admin_users": {
                  Row: {
                    "created_at": string,"display_name": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"display_name"?: string | null,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"display_name"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"ai_capabilities": {
                  Row: {
                    "ai_models": (string)[],"automation_capabilities": (string)[],"business_impact": string | null,"business_problem": string | null,"category": string,"created_at": string,"demo_url": string | null,"description": string | null,"id": string,"integrations": (string)[],"related_project_id": string | null,"slug": string,"solution": string | null,"sort_order": number,"status": string,"title": string,"updated_at": string,"workflow_architecture": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "ai_models"?: (string)[],"automation_capabilities"?: (string)[],"business_impact"?: string | null,"business_problem"?: string | null,"category": string,"created_at"?: string,"demo_url"?: string | null,"description"?: string | null,"id"?: string,"integrations"?: (string)[],"related_project_id"?: string | null,"slug": string,"solution"?: string | null,"sort_order"?: number,"status"?: string,"title": string,"updated_at"?: string,"workflow_architecture"?: string | null
                  }
                  Update: {
                    "ai_models"?: (string)[],"automation_capabilities"?: (string)[],"business_impact"?: string | null,"business_problem"?: string | null,"category"?: string,"created_at"?: string,"demo_url"?: string | null,"description"?: string | null,"id"?: string,"integrations"?: (string)[],"related_project_id"?: string | null,"slug"?: string,"solution"?: string | null,"sort_order"?: number,"status"?: string,"title"?: string,"updated_at"?: string,"workflow_architecture"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "ai_capabilities_related_project_id_fkey"
      columns: ["related_project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    }
                  ]
                },"ai_capability_media": {
                  Row: {
                    "ai_capability_id": string,"alt_text": string | null,"id": string,"media_id": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "ai_capability_id": string,"alt_text"?: string | null,"id"?: string,"media_id": string,"sort_order"?: number
                  }
                  Update: {
                    "ai_capability_id"?: string,"alt_text"?: string | null,"id"?: string,"media_id"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "ai_capability_media_ai_capability_id_fkey"
      columns: ["ai_capability_id"]
isOneToOne: false
      referencedRelation: "ai_capabilities"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ai_capability_media_media_id_fkey"
      columns: ["media_id"]
isOneToOne: false
      referencedRelation: "media_assets"
      referencedColumns: ["id"]
    }
                  ]
                },"ai_capability_technologies": {
                  Row: {
                    "ai_capability_id": string,"sort_order": number,"technology_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "ai_capability_id": string,"sort_order"?: number,"technology_id": string
                  }
                  Update: {
                    "ai_capability_id"?: string,"sort_order"?: number,"technology_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ai_capability_technologies_ai_capability_id_fkey"
      columns: ["ai_capability_id"]
isOneToOne: false
      referencedRelation: "ai_capabilities"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ai_capability_technologies_technology_id_fkey"
      columns: ["technology_id"]
isOneToOne: false
      referencedRelation: "technologies"
      referencedColumns: ["id"]
    }
                  ]
                },"audit_logs": {
                  Row: {
                    "action": string,"actor": string | null,"created_at": string,"id": string,"new_data": Json | null,"old_data": Json | null,"record_id": string,"table_name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor"?: string | null,"created_at"?: string,"id"?: string,"new_data"?: Json | null,"old_data"?: Json | null,"record_id": string,"table_name": string
                  }
                  Update: {
                    "action"?: string,"actor"?: string | null,"created_at"?: string,"id"?: string,"new_data"?: Json | null,"old_data"?: Json | null,"record_id"?: string,"table_name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"awards": {
                  Row: {
                    "awarded_on": string | null,"created_at": string,"description": string | null,"end_date": string | null,"id": string,"issuer": string | null,"sort_order": number,"title": string,"updated_at": string,"visible": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "awarded_on"?: string | null,"created_at"?: string,"description"?: string | null,"end_date"?: string | null,"id"?: string,"issuer"?: string | null,"sort_order"?: number,"title": string,"updated_at"?: string,"visible"?: boolean
                  }
                  Update: {
                    "awarded_on"?: string | null,"created_at"?: string,"description"?: string | null,"end_date"?: string | null,"id"?: string,"issuer"?: string | null,"sort_order"?: number,"title"?: string,"updated_at"?: string,"visible"?: boolean
                  }
                  Relationships: [
                    
                  ]
                },"certificates": {
                  Row: {
                    "created_at": string,"credential_id": string | null,"expiration_date": string | null,"id": string,"issue_date": string | null,"issuer": string,"media_id": string | null,"name": string,"sort_order": number,"updated_at": string,"verify_url": string | null,"visible": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"credential_id"?: string | null,"expiration_date"?: string | null,"id"?: string,"issue_date"?: string | null,"issuer": string,"media_id"?: string | null,"name": string,"sort_order"?: number,"updated_at"?: string,"verify_url"?: string | null,"visible"?: boolean
                  }
                  Update: {
                    "created_at"?: string,"credential_id"?: string | null,"expiration_date"?: string | null,"id"?: string,"issue_date"?: string | null,"issuer"?: string,"media_id"?: string | null,"name"?: string,"sort_order"?: number,"updated_at"?: string,"verify_url"?: string | null,"visible"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "certificates_media_id_fkey"
      columns: ["media_id"]
isOneToOne: false
      referencedRelation: "media_assets"
      referencedColumns: ["id"]
    }
                  ]
                },"content_revisions": {
                  Row: {
                    "action": string,"actor": string | null,"created_at": string,"data": NonNullable<Json>,"id": string,"record_id": string,"table_name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor"?: string | null,"created_at"?: string,"data": NonNullable<Json>,"id"?: string,"record_id": string,"table_name": string
                  }
                  Update: {
                    "action"?: string,"actor"?: string | null,"created_at"?: string,"data"?: NonNullable<Json>,"id"?: string,"record_id"?: string,"table_name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"content_snapshots": {
                  Row: {
                    "id": string,"is_current": boolean,"module": string,"note": string | null,"payload": NonNullable<Json>,"published_at": string,"published_by": string | null,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"is_current"?: boolean,"module": string,"note"?: string | null,"payload": NonNullable<Json>,"published_at"?: string,"published_by"?: string | null,"version": number
                  }
                  Update: {
                    "id"?: string,"is_current"?: boolean,"module"?: string,"note"?: string | null,"payload"?: NonNullable<Json>,"published_at"?: string,"published_by"?: string | null,"version"?: number
                  }
                  Relationships: [
                    
                  ]
                },"education": {
                  Row: {
                    "created_at": string,"degree": string | null,"description": string | null,"end_date": string | null,"gpa": string | null,"id": string,"institution": string,"logo_media_id": string | null,"major": string | null,"sort_order": number,"start_date": string | null,"updated_at": string,"visible": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"degree"?: string | null,"description"?: string | null,"end_date"?: string | null,"gpa"?: string | null,"id"?: string,"institution": string,"logo_media_id"?: string | null,"major"?: string | null,"sort_order"?: number,"start_date"?: string | null,"updated_at"?: string,"visible"?: boolean
                  }
                  Update: {
                    "created_at"?: string,"degree"?: string | null,"description"?: string | null,"end_date"?: string | null,"gpa"?: string | null,"id"?: string,"institution"?: string,"logo_media_id"?: string | null,"major"?: string | null,"sort_order"?: number,"start_date"?: string | null,"updated_at"?: string,"visible"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "education_logo_media_id_fkey"
      columns: ["logo_media_id"]
isOneToOne: false
      referencedRelation: "media_assets"
      referencedColumns: ["id"]
    }
                  ]
                },"experience_items": {
                  Row: {
                    "body": string,"created_at": string,"experience_id": string,"id": string,"kind": string,"sort_order": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"created_at"?: string,"experience_id": string,"id"?: string,"kind": string,"sort_order"?: number,"updated_at"?: string
                  }
                  Update: {
                    "body"?: string,"created_at"?: string,"experience_id"?: string,"id"?: string,"kind"?: string,"sort_order"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "experience_items_experience_id_fkey"
      columns: ["experience_id"]
isOneToOne: false
      referencedRelation: "experiences"
      referencedColumns: ["id"]
    }
                  ]
                },"experience_technologies": {
                  Row: {
                    "experience_id": string,"sort_order": number,"technology_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "experience_id": string,"sort_order"?: number,"technology_id": string
                  }
                  Update: {
                    "experience_id"?: string,"sort_order"?: number,"technology_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "experience_technologies_experience_id_fkey"
      columns: ["experience_id"]
isOneToOne: false
      referencedRelation: "experiences"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "experience_technologies_technology_id_fkey"
      columns: ["technology_id"]
isOneToOne: false
      referencedRelation: "technologies"
      referencedColumns: ["id"]
    }
                  ]
                },"experiences": {
                  Row: {
                    "company": string,"company_logo_media_id": string | null,"company_url": string | null,"created_at": string,"description": string | null,"employment_type": string | null,"end_date": string | null,"id": string,"is_current": boolean,"location": string | null,"position": string,"sort_order": number,"start_date": string,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "company": string,"company_logo_media_id"?: string | null,"company_url"?: string | null,"created_at"?: string,"description"?: string | null,"employment_type"?: string | null,"end_date"?: string | null,"id"?: string,"is_current"?: boolean,"location"?: string | null,"position": string,"sort_order"?: number,"start_date": string,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "company"?: string,"company_logo_media_id"?: string | null,"company_url"?: string | null,"created_at"?: string,"description"?: string | null,"employment_type"?: string | null,"end_date"?: string | null,"id"?: string,"is_current"?: boolean,"location"?: string | null,"position"?: string,"sort_order"?: number,"start_date"?: string,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "experiences_company_logo_media_id_fkey"
      columns: ["company_logo_media_id"]
isOneToOne: false
      referencedRelation: "media_assets"
      referencedColumns: ["id"]
    }
                  ]
                },"media_assets": {
                  Row: {
                    "alt_text": string | null,"created_at": string,"created_by": string | null,"height": number | null,"id": string,"mime_type": string,"original_name": string | null,"published_at": string | null,"size_bytes": number,"source_path": string | null,"storage_path": string,"updated_at": string,"width": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "alt_text"?: string | null,"created_at"?: string,"created_by"?: string | null,"height"?: number | null,"id"?: string,"mime_type": string,"original_name"?: string | null,"published_at"?: string | null,"size_bytes": number,"source_path"?: string | null,"storage_path": string,"updated_at"?: string,"width"?: number | null
                  }
                  Update: {
                    "alt_text"?: string | null,"created_at"?: string,"created_by"?: string | null,"height"?: number | null,"id"?: string,"mime_type"?: string,"original_name"?: string | null,"published_at"?: string | null,"size_bytes"?: number,"source_path"?: string | null,"storage_path"?: string,"updated_at"?: string,"width"?: number | null
                  }
                  Relationships: [
                    
                  ]
                },"profile_titles": {
                  Row: {
                    "created_at": string,"id": string,"sort_order": number,"title": string,"updated_at": string,"visible": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"sort_order"?: number,"title": string,"updated_at"?: string,"visible"?: boolean
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"sort_order"?: number,"title"?: string,"updated_at"?: string,"visible"?: boolean
                  }
                  Relationships: [
                    
                  ]
                },"profiles": {
                  Row: {
                    "availability_message": string | null,"availability_status": string | null,"avatar_media_id": string | null,"contact_email": string | null,"cover_media_id": string | null,"display_name": string | null,"full_name": string | null,"headline": string | null,"id": boolean,"intro": string | null,"location": string | null,"phone": string | null,"primary_cta_label": string | null,"primary_cta_url": string | null,"resume_id": string | null,"secondary_cta_label": string | null,"secondary_cta_url": string | null,"summary": string | null,"updated_at": string,"years_experience": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "availability_message"?: string | null,"availability_status"?: string | null,"avatar_media_id"?: string | null,"contact_email"?: string | null,"cover_media_id"?: string | null,"display_name"?: string | null,"full_name"?: string | null,"headline"?: string | null,"id"?: boolean,"intro"?: string | null,"location"?: string | null,"phone"?: string | null,"primary_cta_label"?: string | null,"primary_cta_url"?: string | null,"resume_id"?: string | null,"secondary_cta_label"?: string | null,"secondary_cta_url"?: string | null,"summary"?: string | null,"updated_at"?: string,"years_experience"?: string | null
                  }
                  Update: {
                    "availability_message"?: string | null,"availability_status"?: string | null,"avatar_media_id"?: string | null,"contact_email"?: string | null,"cover_media_id"?: string | null,"display_name"?: string | null,"full_name"?: string | null,"headline"?: string | null,"id"?: boolean,"intro"?: string | null,"location"?: string | null,"phone"?: string | null,"primary_cta_label"?: string | null,"primary_cta_url"?: string | null,"resume_id"?: string | null,"secondary_cta_label"?: string | null,"secondary_cta_url"?: string | null,"summary"?: string | null,"updated_at"?: string,"years_experience"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "profiles_avatar_media_id_fkey"
      columns: ["avatar_media_id"]
isOneToOne: false
      referencedRelation: "media_assets"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "profiles_cover_media_id_fkey"
      columns: ["cover_media_id"]
isOneToOne: false
      referencedRelation: "media_assets"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "profiles_resume_id_fkey"
      columns: ["resume_id"]
isOneToOne: false
      referencedRelation: "resumes"
      referencedColumns: ["id"]
    }
                  ]
                },"project_categories": {
                  Row: {
                    "created_at": string,"id": string,"name": string,"slug": string,"sort_order": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"name": string,"slug": string,"sort_order"?: number,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"name"?: string,"slug"?: string,"sort_order"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"project_items": {
                  Row: {
                    "body": string,"created_at": string,"id": string,"kind": string,"project_id": string,"sort_order": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"created_at"?: string,"id"?: string,"kind": string,"project_id": string,"sort_order"?: number,"updated_at"?: string
                  }
                  Update: {
                    "body"?: string,"created_at"?: string,"id"?: string,"kind"?: string,"project_id"?: string,"sort_order"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "project_items_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    }
                  ]
                },"project_media": {
                  Row: {
                    "alt_text": string | null,"id": string,"media_id": string,"project_id": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "alt_text"?: string | null,"id"?: string,"media_id": string,"project_id": string,"sort_order"?: number
                  }
                  Update: {
                    "alt_text"?: string | null,"id"?: string,"media_id"?: string,"project_id"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "project_media_media_id_fkey"
      columns: ["media_id"]
isOneToOne: false
      referencedRelation: "media_assets"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "project_media_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    }
                  ]
                },"project_roles": {
                  Row: {
                    "id": string,"project_id": string,"role": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"project_id": string,"role": string,"sort_order"?: number
                  }
                  Update: {
                    "id"?: string,"project_id"?: string,"role"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "project_roles_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    }
                  ]
                },"project_technologies": {
                  Row: {
                    "project_id": string,"sort_order": number,"technology_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "project_id": string,"sort_order"?: number,"technology_id": string
                  }
                  Update: {
                    "project_id"?: string,"sort_order"?: number,"technology_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "project_technologies_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "project_technologies_technology_id_fkey"
      columns: ["technology_id"]
isOneToOne: false
      referencedRelation: "technologies"
      referencedColumns: ["id"]
    }
                  ]
                },"projects": {
                  Row: {
                    "architecture": string | null,"category_id": string | null,"client": string | null,"cover_media_id": string | null,"created_at": string,"demo_url": string | null,"docs_url": string | null,"end_date": string | null,"featured": boolean,"full_description": string | null,"hide_repo_link": boolean,"id": string,"live_url": string | null,"project_status": string | null,"project_type": string | null,"published_at": string | null,"repo_url": string | null,"search": unknown,"seo_description": string | null,"seo_title": string | null,"short_description": string | null,"slug": string,"sort_order": number,"start_date": string | null,"status": string,"thumbnail_media_id": string | null,"title": string,"updated_at": string,"video_url": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "architecture"?: string | null,"category_id"?: string | null,"client"?: string | null,"cover_media_id"?: string | null,"created_at"?: string,"demo_url"?: string | null,"docs_url"?: string | null,"end_date"?: string | null,"featured"?: boolean,"full_description"?: string | null,"hide_repo_link"?: boolean,"id"?: string,"live_url"?: string | null,"project_status"?: string | null,"project_type"?: string | null,"published_at"?: string | null,"repo_url"?: string | null,"search"?: never,"seo_description"?: string | null,"seo_title"?: string | null,"short_description"?: string | null,"slug": string,"sort_order"?: number,"start_date"?: string | null,"status"?: string,"thumbnail_media_id"?: string | null,"title": string,"updated_at"?: string,"video_url"?: string | null
                  }
                  Update: {
                    "architecture"?: string | null,"category_id"?: string | null,"client"?: string | null,"cover_media_id"?: string | null,"created_at"?: string,"demo_url"?: string | null,"docs_url"?: string | null,"end_date"?: string | null,"featured"?: boolean,"full_description"?: string | null,"hide_repo_link"?: boolean,"id"?: string,"live_url"?: string | null,"project_status"?: string | null,"project_type"?: string | null,"published_at"?: string | null,"repo_url"?: string | null,"search"?: never,"seo_description"?: string | null,"seo_title"?: string | null,"short_description"?: string | null,"slug"?: string,"sort_order"?: number,"start_date"?: string | null,"status"?: string,"thumbnail_media_id"?: string | null,"title"?: string,"updated_at"?: string,"video_url"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "projects_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "project_categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "projects_cover_media_id_fkey"
      columns: ["cover_media_id"]
isOneToOne: false
      referencedRelation: "media_assets"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "projects_thumbnail_media_id_fkey"
      columns: ["thumbnail_media_id"]
isOneToOne: false
      referencedRelation: "media_assets"
      referencedColumns: ["id"]
    }
                  ]
                },"resumes": {
                  Row: {
                    "id": string,"is_active": boolean,"language": string,"media_id": string,"title": string,"updated_at": string,"uploaded_at": string,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"is_active"?: boolean,"language": string,"media_id": string,"title": string,"updated_at"?: string,"uploaded_at"?: string,"version"?: number
                  }
                  Update: {
                    "id"?: string,"is_active"?: boolean,"language"?: string,"media_id"?: string,"title"?: string,"updated_at"?: string,"uploaded_at"?: string,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "resumes_media_id_fkey"
      columns: ["media_id"]
isOneToOne: false
      referencedRelation: "media_assets"
      referencedColumns: ["id"]
    }
                  ]
                },"seo_pages": {
                  Row: {
                    "created_at": string,"description": string | null,"id": string,"og_image_media_id": string | null,"page_key": string,"robots_index": boolean,"title": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description"?: string | null,"id"?: string,"og_image_media_id"?: string | null,"page_key": string,"robots_index"?: boolean,"title"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"description"?: string | null,"id"?: string,"og_image_media_id"?: string | null,"page_key"?: string,"robots_index"?: boolean,"title"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "seo_pages_og_image_media_id_fkey"
      columns: ["og_image_media_id"]
isOneToOne: false
      referencedRelation: "media_assets"
      referencedColumns: ["id"]
    }
                  ]
                },"seo_settings": {
                  Row: {
                    "author": string | null,"canonical_url": string | null,"favicon_media_id": string | null,"id": boolean,"meta_description": string | null,"og_description": string | null,"og_image_media_id": string | null,"og_title": string | null,"robots_follow": boolean,"robots_index": boolean,"site_title": string | null,"twitter_card": string,"twitter_handle": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author"?: string | null,"canonical_url"?: string | null,"favicon_media_id"?: string | null,"id"?: boolean,"meta_description"?: string | null,"og_description"?: string | null,"og_image_media_id"?: string | null,"og_title"?: string | null,"robots_follow"?: boolean,"robots_index"?: boolean,"site_title"?: string | null,"twitter_card"?: string,"twitter_handle"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "author"?: string | null,"canonical_url"?: string | null,"favicon_media_id"?: string | null,"id"?: boolean,"meta_description"?: string | null,"og_description"?: string | null,"og_image_media_id"?: string | null,"og_title"?: string | null,"robots_follow"?: boolean,"robots_index"?: boolean,"site_title"?: string | null,"twitter_card"?: string,"twitter_handle"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "seo_settings_favicon_media_id_fkey"
      columns: ["favicon_media_id"]
isOneToOne: false
      referencedRelation: "media_assets"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "seo_settings_og_image_media_id_fkey"
      columns: ["og_image_media_id"]
isOneToOne: false
      referencedRelation: "media_assets"
      referencedColumns: ["id"]
    }
                  ]
                },"site_sections": {
                  Row: {
                    "anchor_id": string,"key": string,"nav_label": string | null,"sort_order": number,"title_highlight": string | null,"title_prefix": string | null,"updated_at": string,"visible": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "anchor_id": string,"key": string,"nav_label"?: string | null,"sort_order"?: number,"title_highlight"?: string | null,"title_prefix"?: string | null,"updated_at"?: string,"visible"?: boolean
                  }
                  Update: {
                    "anchor_id"?: string,"key"?: string,"nav_label"?: string | null,"sort_order"?: number,"title_highlight"?: string | null,"title_prefix"?: string | null,"updated_at"?: string,"visible"?: boolean
                  }
                  Relationships: [
                    
                  ]
                },"site_settings": {
                  Row: {
                    "contact_email_to": string | null,"copyright_holder": string | null,"default_language": string,"default_theme": string,"footer_text": string | null,"id": boolean,"logo_media_id": string | null,"site_name": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "contact_email_to"?: string | null,"copyright_holder"?: string | null,"default_language"?: string,"default_theme"?: string,"footer_text"?: string | null,"id"?: boolean,"logo_media_id"?: string | null,"site_name"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "contact_email_to"?: string | null,"copyright_holder"?: string | null,"default_language"?: string,"default_theme"?: string,"footer_text"?: string | null,"id"?: boolean,"logo_media_id"?: string | null,"site_name"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "site_settings_logo_media_id_fkey"
      columns: ["logo_media_id"]
isOneToOne: false
      referencedRelation: "media_assets"
      referencedColumns: ["id"]
    }
                  ]
                },"skill_categories": {
                  Row: {
                    "created_at": string,"description": string | null,"icon": string | null,"id": string,"name": string,"slug": string,"sort_order": number,"updated_at": string,"visible": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description"?: string | null,"icon"?: string | null,"id"?: string,"name": string,"slug": string,"sort_order"?: number,"updated_at"?: string,"visible"?: boolean
                  }
                  Update: {
                    "created_at"?: string,"description"?: string | null,"icon"?: string | null,"id"?: string,"name"?: string,"slug"?: string,"sort_order"?: number,"updated_at"?: string,"visible"?: boolean
                  }
                  Relationships: [
                    
                  ]
                },"skills": {
                  Row: {
                    "category_id": string,"created_at": string,"description": string | null,"docs_url": string | null,"featured": boolean,"icon": string | null,"icon_dark_media_id": string | null,"icon_media_id": string | null,"id": string,"name": string,"slug": string,"sort_order": number,"updated_at": string,"visible": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "category_id": string,"created_at"?: string,"description"?: string | null,"docs_url"?: string | null,"featured"?: boolean,"icon"?: string | null,"icon_dark_media_id"?: string | null,"icon_media_id"?: string | null,"id"?: string,"name": string,"slug": string,"sort_order"?: number,"updated_at"?: string,"visible"?: boolean
                  }
                  Update: {
                    "category_id"?: string,"created_at"?: string,"description"?: string | null,"docs_url"?: string | null,"featured"?: boolean,"icon"?: string | null,"icon_dark_media_id"?: string | null,"icon_media_id"?: string | null,"id"?: string,"name"?: string,"slug"?: string,"sort_order"?: number,"updated_at"?: string,"visible"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "skills_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "skill_categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "skills_icon_dark_media_id_fkey"
      columns: ["icon_dark_media_id"]
isOneToOne: false
      referencedRelation: "media_assets"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "skills_icon_media_id_fkey"
      columns: ["icon_media_id"]
isOneToOne: false
      referencedRelation: "media_assets"
      referencedColumns: ["id"]
    }
                  ]
                },"social_links": {
                  Row: {
                    "created_at": string,"icon": string | null,"id": string,"platform": string,"show_in_contact": boolean,"show_in_footer": boolean,"show_in_hero": boolean,"sort_order": number,"updated_at": string,"url": string,"visible": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"icon"?: string | null,"id"?: string,"platform": string,"show_in_contact"?: boolean,"show_in_footer"?: boolean,"show_in_hero"?: boolean,"sort_order"?: number,"updated_at"?: string,"url": string,"visible"?: boolean
                  }
                  Update: {
                    "created_at"?: string,"icon"?: string | null,"id"?: string,"platform"?: string,"show_in_contact"?: boolean,"show_in_footer"?: boolean,"show_in_hero"?: boolean,"sort_order"?: number,"updated_at"?: string,"url"?: string,"visible"?: boolean
                  }
                  Relationships: [
                    
                  ]
                },"technologies": {
                  Row: {
                    "created_at": string,"id": string,"name": string,"skill_id": string | null,"slug": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"name": string,"skill_id"?: string | null,"slug": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"name"?: string,"skill_id"?: string | null,"slug"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "technologies_skill_id_fkey"
      columns: ["skill_id"]
isOneToOne: false
      referencedRelation: "skills"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "activate_resume":
{ Args: { "p_id": string }; Returns: undefined
                           },
"admin_dashboard":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"build_module_payload":
{ Args: { "p_module": string }; Returns: Json
                           },
"get_published_site":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"is_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_http_url":
{ Args: { "u": string }; Returns: boolean
                           },
"is_safe_link":
{ Args: { "u": string }; Returns: boolean
                           },
"is_slug":
{ Args: { "s": string }; Returns: boolean
                           },
"media_json":
{ Args: { "p_id": string }; Returns: Json
                           },
"media_pending_publish":
{ Args: Record<PropertyKey, never>; Returns: {
              "id": string,"storage_path": string
            }[]
                           },
"publish_content":
{ Args: { "p_modules"?: (string)[],"p_note"?: string }; Returns: Json
                           },
"restore_snapshot":
{ Args: { "p_module": string,"p_version": number }; Returns: number
                           },
"row_key":
{ Args: { "j": Json }; Returns: string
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
  "public": {
          Enums: {
            
          }
        }
} as const
