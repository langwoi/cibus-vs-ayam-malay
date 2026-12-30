import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "node --conditions=react-server --env-file-if-exists=.env scripts/bootstrap-admin.mjs",
  },
  datasource: {
    url: env("DIRECT_URL"),
  },
});
