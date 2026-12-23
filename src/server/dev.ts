import { runDevelopment } from "@shivaedev/server/adapters/development.ts";

runDevelopment({ conditions: [], server: "src/server/server.ts", worker: "src/server/worker.ts" });
