export function readEnvironment(env: NodeJS.ProcessEnv) {
  const port = env.PORT ?? "3000";
  if (!/^\d+$/.test(port) || Number(port) < 1 || Number(port) > 65535)
    throw new Error("Invalid PORT");
  const database = env.DATABASE_URL;
  const url = database ? URL.parse(database) : null;
  if (
    !database ||
    !url ||
    !["postgres:", "postgresql:"].includes(url.protocol) ||
    !url.hostname ||
    url.pathname.length < 2
  )
    throw new Error("Invalid DATABASE_URL");
  return { port: Number(port), database };
}
