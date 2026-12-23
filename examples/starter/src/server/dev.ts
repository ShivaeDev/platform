import { runDevelopment } from "@shivaedev/build/adapters/runDevelopment.ts";

runDevelopment({
	migrate: "src/server/migrate.ts",
	server: "src/server/server.ts",
	setup: "src/server/setup-database.ts",
	worker: "src/server/worker.ts",
});
