import type { AuthResponse } from "@supabase/supabase-js";

export function emailSignupResult({ data, error }: AuthResponse) {
  if (error) {
    if (
      error.code === "user_already_exists" ||
      error.code === "email_exists" ||
      /already registered/i.test(error.message)
    ) {
      return "duplicate";
    }
    return "error";
  }
  if (data.session) return "signed-in";

  // Supabase can return HTTP 200 with an empty identity list for repeat signups.
  if (data.user?.identities?.length === 0 && !data.user.invited_at) return "duplicate";
  return data.user?.confirmation_sent_at ? "confirmation-sent" : "unconfirmed";
}
