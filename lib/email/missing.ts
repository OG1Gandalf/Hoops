/** True when PostgREST/Postgres says the relation is missing. */
export function isMissingRelation(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  if (error.code === "PGRST205" || error.code === "42P01") return true;
  const msg = (error.message ?? "").toLowerCase();
  return (
    msg.includes("could not find the table") ||
    (msg.includes('relation "') && msg.includes("does not exist"))
  );
}
