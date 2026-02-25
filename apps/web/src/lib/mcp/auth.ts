import { createAdminClient } from "@/lib/supabase/admin";

/**
 * SHA-256 hash an API key string.
 * Returns the hex-encoded hash.
 */
export async function hashApiKey(key: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(key);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Result of a successful authentication.
 */
export interface AuthResult {
  userId: string;
  profileId: string;
}

/**
 * Authenticate an MCP request by API key.
 *
 * 1. SHA-256 hash the provided key
 * 2. Look up the hash in profiles.mcp_api_key_hash
 * 3. Return the user/profile ID if found, null otherwise
 */
export async function authenticateRequest(
  apiKey: string
): Promise<AuthResult | null> {
  if (!apiKey || apiKey.length < 10) {
    return null;
  }

  const hash = await hashApiKey(apiKey);
  const supabase = createAdminClient();

  const { data, error } = await supabase
    .from("profiles")
    .select("id")
    .eq("mcp_api_key_hash", hash)
    .is("deleted_at", null)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return {
    userId: data.id,
    profileId: data.id,
  };
}

/**
 * Generate a new MCP API key with a `kv_` prefix.
 *
 * Returns:
 * - key: the full plaintext key (shown to user once)
 * - hash: the SHA-256 hex hash (stored in DB)
 * - prefix: the first 8 chars of the key (stored for identification)
 */
export async function generateApiKey(): Promise<{
  key: string;
  hash: string;
  prefix: string;
}> {
  // Generate 32 random bytes -> 64 hex chars
  const randomBytes = new Uint8Array(32);
  crypto.getRandomValues(randomBytes);
  const hex = Array.from(randomBytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  const key = `kv_${hex}`;
  const hash = await hashApiKey(key);
  const prefix = key.slice(0, 8);

  return { key, hash, prefix };
}
