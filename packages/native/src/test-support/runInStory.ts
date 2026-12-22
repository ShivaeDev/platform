import * as NodeCrypto from "@effect/platform-node/NodeCrypto";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { ConfigProvider, Console, Effect, Layer, Path } from "effect";
import { CliError, Command } from "effect/cli";
import { FetchHttpClient } from "effect/http";
import * as TestConsole from "effect/testing/TestConsole";
import { withLive } from "@shivaedev/test/withLive.ts";
import { updatesCommand } from "#server/feed/updatesCommand.ts";
import { releaseCommand } from "#server/release/command.ts";
import { syncCommand } from "#syncCommand.ts";

const nativeCommand = Command.make("shivaedev-native").pipe(Command.withSubcommands([releaseCommand, syncCommand, updatesCommand]));

const COMPUTER = Layer.merge(FetchHttpClient.layer, NodeServices.layer);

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
	);
}

type Computer = typeof COMPUTER;

// The command in the story's own process instead of its program. It prints to the console of the caller. The files, the programs and the
// network it meets are this computer's own unless the story brings others.
export function commandInStory(root: string, args: readonly string[], env: Readonly<Record<string, string>> = {}, computer: Computer = COMPUTER) {
	return Command.runWith(nativeCommand, { version: "0.0.0" })(args).pipe(
		withLive,
		Effect.provide([pathsIn(root).pipe(Layer.provideMerge(computer)), NodeCrypto.layer, ConfigProvider.layer(ConfigProvider.fromEnv({ env }))]),
	);
}

// Runs the command and gives what it printed or why it refused.
export const runInStory = Effect.fn("NativeStory.runInStory")((...run: Parameters<typeof commandInStory>) =>
	commandInStory(...run).pipe(
		Effect.andThen(Effect.map(TestConsole.logLines, (lines) => lines.map(String))),
		Effect.catch((error) => {
			const printed = CliError.isCliError(error) ? TestConsole.errorLines : Effect.succeed([error.message]);
			return Effect.map(printed, (lines) => `refused: ${lines.join("\n").trim()}`);
		}),
		Effect.provideServiceEffect(Console.Console, TestConsole.make),
	),
);
