import { Effect, Option, Stream } from "effect";
import { startCommand } from "@shivaedev/command/runCommand.ts";
import { runCommand } from "#server/runCommand.ts";

export const containerReady = Effect.fn("Container.containerReady")(function* (name: string) {
	const since = yield* runCommand("docker", ["inspect", "--format", "{{.State.StartedAt}}", name]);
	yield* Effect.scoped(
		Effect.gen(function* () {
			const logs = yield* startCommand("docker", ["logs", "--follow", "--since", since, name]);
			yield* Effect.forkScoped(Stream.runDrain(logs.stdout));
			// The initialization server accepts only socket connections; wait for the final TCP server.
			let listening = false;
			const ready = yield* logs.stderr.pipe(
				Stream.filter((line) => {
					listening ||= line.includes("listening on IPv4 address");
					return listening && line.includes("database system is ready to accept connections");
				}),
				Stream.runHead,
			);
			if (Option.isNone(ready)) {
				return yield* Effect.die(new Error(`PostgreSQL in ${name} exited before accepting connections`));
			}
		}),
	);
});
