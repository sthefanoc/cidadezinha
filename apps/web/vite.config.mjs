import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";
import { resolve, sep } from "node:path";
import { defineConfig } from "vite";

const root = fileURLToPath(new URL("../../", import.meta.url));
export function assertClientModule(id) {
  for (const name of ["packages/engine", "apps/server"]) {
    if (id.startsWith(resolve(root, name) + sep))
      throw new Error("Server-only module in web graph");
  }
}
export default defineConfig({
  plugins: [
    tailwindcss(),
    {
      name: "client-boundary",
      load(id) {
        assertClientModule(id);
        return null;
      },
    },
  ],
});
