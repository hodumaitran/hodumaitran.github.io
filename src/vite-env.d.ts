/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Public Supabase API URL (local: http://127.0.0.1:54321). */
  readonly VITE_SUPABASE_URL?: string;
  /** Public anon/publishable key. NEVER put a service_role/secret key here. */
  readonly VITE_SUPABASE_ANON_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
