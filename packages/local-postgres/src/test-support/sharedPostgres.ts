import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { environmentGate } from "#test/environmentGate.ts";
import { postgresDefinition } from "#test/postgres.ts";
import { SERVER } from "#test/postgresEngine.ts";

const serviceGate = await environmentGate("the local PostgreSQL service and host psql", "psql", ["-X", "--dbname", SERVER, "-c", "SELECT 1"]);

export const sharedPostgres = storyKit({
	...postgresDefinition,
	name: "shared postgres",
	runIf: serviceGate.configured
		? await environmentGate("a local Docker daemon", "docker", ["--host=unix:///var/run/docker.sock", "info"])
		: serviceGate,
});
