import * as NodeCrypto from "@effect/platform-node/NodeCrypto";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { ConfigProvider, Console, Effect, Layer, Path } from "effect";
import { CliError, Command } from "effect/cli";
import * as TestConsole from "effect/testing/TestConsole";
import { withLive } from "@shivaedev/test/withLive.ts";
import { updatesCommand } from "#server/feed/updatesCommand.ts";
import { syncCommand } from "#syncCommand.ts";

const nativeCommand = Command.make("shivaedev-native").pipe(Command.withSubcommands([syncCommand, updatesCommand]));

let runs = 0;

// The paths of a program that a shell starts in this folder. A process loads a module once for each address, so each run reads the
// declaration under a new one.
function pathsIn(root: string) {
	return Layer.effect(
		Path.Path,
		Effect.map(Path.Path, (path) => ({
			...path,
			resolve: (...places: readonly string[]) => path.resolve(root, ...places),
			toFileUrl: (file: string) => {
				runs += 1;
				return Effect.map(path.toFileUrl(file), (url) => new URL(`?run=${runs}`, url));
			},
		})),
	).pipe(Layer.provideMerge(NodeServices.layer));
}

// Runs the command in the story's own process instead of starting its program, and gives what it printed or why it refused.
export const runInStory = Effect.fn("NativeStory.runInStory")((root: string, args: readonly string[], env: Readonly<Record<string, string>> = {}) =>
	Command.runWith(nativeCommand, { version: "0.0.0" })(args).pipe(
		withLive,
		Effect.andThen(Effect.map(TestConsole.logLines, (lines) => lines.map(String))),
		Effect.catch((error) => {
			const printed = CliError.isCliError(error) ? TestConsole.errorLines : Effect.succeed([error.message]);
			return Effect.map(printed, (lines) => `refused: ${lines.join("\n").trim()}`);
		}),
		Effect.provideServiceEffect(Console.Console, TestConsole.make),
		Effect.provide([pathsIn(root), NodeCrypto.layer, ConfigProvider.layer(ConfigProvider.fromEnv({ env }))]),
	),
);
