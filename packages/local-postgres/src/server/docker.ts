import { Config, Effect } from "effect";
import { LocalPostgresError } from "#server/LocalPostgresError.ts";
import { type CommandOptions, runCommand } from "#server/runCommand.ts";

export const docker = Effect.fn("LocalPostgres.docker")(function* (args: readonly string[], options: CommandOptions = {}) {
	const context = yield* Config.String("DOCKER_CONTEXT").pipe(Config.withDefault(""));
	const host = yield* Config.String("DOCKER_HOST").pipe(Config.withDefault(""));
	const settings = {
		...options,
		env: { ...options.env, "DOCKER_CONTEXT": context, "DOCKER_HOST": host },
		extendEnv: true,
	};
	const endpoint =
		(!context && host)
		|| (yield* runCommand("docker", ["context", "inspect", ...(context ? [context] : []), "--format", "{{.Endpoints.docker.Host}}"], settings));
	const url = yield* Effect.try({ catch: () => new LocalPostgresError({ message: "Invalid Docker endpoint." }), try: () => new URL(endpoint) });
	if (
		!(
			(["unix:", "npipe:"].includes(url.protocol) && ["", "localhost"].includes(url.hostname))
			|| (url.protocol === "tcp:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname))
		)
	) {
		return yield* new LocalPostgresError({ message: "Local database setup requires a local Docker endpoint; remote contexts are refused." });
	}
	return yield* runCommand("docker", args, { ...settings, env: { ...settings.env, "DOCKER_CONTEXT": "", "DOCKER_HOST": endpoint } });
});
