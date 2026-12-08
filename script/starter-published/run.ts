import { Effect, type PlatformError, type Sink, Stdio, Stream } from "effect";
import { startCommand } from "@shivaedev/command/runCommand.ts";
import { requireThat } from "#package-check/io.ts";

export const runStarter = Effect.fn("Published.runStarter")(function* (
	cwd: string,
	database: string,
	environment: Readonly<Record<string, string>> = {},
) {
	const stdio = yield* Stdio.Stdio;
	yield* Effect.log("Generated app: pnpm run ready");
	const running = yield* startCommand("pnpm", ["run", "ready"], {
		cwd,
		env: { ...environment, "TEST_DATABASE_URL": database },
		extendEnv: true,
	});
	// The run takes minutes, so its output reaches the terminal as it arrives and is kept for the checks below.
	function shown(lines: Stream.Stream<string, PlatformError.PlatformError>, sink: Sink.Sink<void, Uint8Array, never, PlatformError.PlatformError>) {
		return lines.pipe(
			Stream.tap((line) => Stream.run(Stream.make(new TextEncoder().encode(`${line}\n`)), sink)),
			Stream.runCollect,
			Effect.map((kept) => kept.join("\n")),
		);
	}
	const [stdout, stderr, code] = yield* Effect.all([shown(running.stdout, stdio.stdout()), shown(running.stderr, stdio.stderr()), running.exitCode], {
		concurrency: "unbounded",
	});
	const warnings = `${stdout}\n${stderr}`.split(/\r?\n/u).filter((line) => line.includes("Timeout terminating forks worker"));
	yield* requireThat(warnings.length === 0, `Generated app in ${cwd}: Vitest workers did not exit cleanly:\n${warnings.join("\n")}`);
	yield* requireThat(code === 0, `Generated app: pnpm run ready failed (exit ${code}).\n${stdout}\n${stderr}`);
}, Effect.scoped);
