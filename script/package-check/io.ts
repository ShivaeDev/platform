import { Config, Effect, FileSystem } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";

export const command = Effect.fn("Packed.command")(function* (cwd: string, executable: string, args: readonly string[]) {
	const count = yield* Config.Int("GIT_CONFIG_COUNT").pipe(Config.withDefault(0));
	// A generated app's initial commit must not leave detached packers racing scoped cleanup.
	const env = {
		"GIT_CONFIG_COUNT": String(count + 2),
		[`GIT_CONFIG_KEY_${count}`]: "gc.auto",
		[`GIT_CONFIG_VALUE_${count}`]: "0",
		[`GIT_CONFIG_KEY_${count + 1}`]: "maintenance.auto",
		[`GIT_CONFIG_VALUE_${count + 1}`]: "false",
	};
	function failed(detail: string) {
		return new Error(`${executable} ${args.join(" ")} failed in ${cwd}: ${detail}`);
	}
	const result = yield* runCommand(executable, args, { cwd, env, extendEnv: true }).pipe(
		Effect.timeoutOrElse({ duration: "180 seconds", orElse: () => Effect.fail(failed("timed out after 180000ms")) }),
		Effect.mapError((cause) => (cause instanceof Error ? cause : failed(String(cause)))),
	);
	if (result.exitCode !== 0) {
		return yield* Effect.fail(failed(`exited with code ${result.exitCode}\n${result.stderr}\n${result.stdout}`));
	}
	return result.stdout;
});
export function writeJson(path: string, value: unknown) {
	return Effect.flatMap(FileSystem.FileSystem, (fs) => fs.writeFileString(path, `${JSON.stringify(value, null, 2)}\n`));
}
export function requireThat(condition: boolean, message: string) {
	return condition ? Effect.void : Effect.fail(new Error(message));
}
