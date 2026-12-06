/**
 * Central environment configuration. All secrets are read from
 * process.env at runtime — never hardcode keys anywhere in the codebase.
 */

export const env = {
  geminiApiKey: process.env.GEMINI_API_KEY ?? "",
  cohereApiKey: process.env.COHERE_API_KEY ?? "",
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
  langfusePublicKey: process.env.NEXT_PUBLIC_LANGFUSE_PUBLIC_KEY ?? "",
  langfuseSecretKey: process.env.LANGFUSE_SECRET_KEY ?? "",
  langfuseHost: process.env.NEXT_PUBLIC_LANGFUSE_HOST ?? "https://cloud.langfuse.com",
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "",
  adminEmails: process.env.ADMIN_EMAILS ?? "",
  defaultTokenLimit: Number(process.env.DEFAULT_TOKEN_LIMIT ?? 5000) || 5000,
  evalApiKey: process.env.EVAL_API_KEY ?? "",
};

export const isServerEnvComplete = (): boolean => {
  return Boolean(
    env.geminiApiKey &&
      env.supabaseUrl &&
      env.supabaseServiceRoleKey
  );
};

export const hasCohere = (): boolean => Boolean(env.cohereApiKey);
export const hasLangfuse = (): boolean =>
  Boolean(env.langfusePublicKey && env.langfuseSecretKey);