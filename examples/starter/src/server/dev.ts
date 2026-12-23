import { runDevelopment } from "@shivaedev/build/adapters/development.ts";

runDevelopment({
	conditions: ["@shivaedev/source"],
	migrate: "src/server/migrate.ts",
	server: "src/server/server.ts",
	setup: "src/server/setup-database.ts",
	worker: "src/server/worker.ts",
});
