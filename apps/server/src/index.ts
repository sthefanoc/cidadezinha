import { readEnvironment } from "./env.js";
import { createService } from "./service.js";
const { port } = readEnvironment(process.env);
const { http, io } = createService(
  process.env.PUBLIC_ORIGIN ?? `http://localhost:${port}`,
);
http.listen(port);
for (const signal of ["SIGTERM", "SIGINT"])
  process.once(signal, () => void io.close());
