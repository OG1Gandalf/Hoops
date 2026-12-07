/** Cookie that pins which workspace the signed-in user is viewing. */
export const WORKSPACE_COOKIE = "hoops_workspace_id";
export const WORKSPACE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // 1 year

export function workspaceCookieOptions() {
  return {
    path: "/",
    sameSite: "lax" as const,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    maxAge: WORKSPACE_COOKIE_MAX_AGE,
  };
}
