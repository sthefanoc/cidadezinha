import { recover, cleanup, counters } from "./recovery.js";
import { Pool } from "pg";
import { readEnvironment } from "./env.js";
import { createService } from "./service.js";
const { port, database } = readEnvironment(process.env);
const pool = new Pool({ connectionString: database });
pool.on("error", () => console.error("Database connection lost"));
const { http, io } = createService(
  process.env.PUBLIC_ORIGIN ?? `http://localhost:${port}`,
  pool,
);
await recover(pool);
setInterval(() => {
  console.info("Service counters", counters);
  void cleanup(pool).catch(() => console.error("Cleanup unavailable"));
}, 3600000).unref();
http.listen(port);
for (const signal of ["SIGTERM", "SIGINT"])
  process.once(signal, () => void io.close(() => void pool.end()));
