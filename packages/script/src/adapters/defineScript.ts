import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { Effect, type Scope } from "effect";
import { CliConfig, Command, GlobalFlag } from "effect/cli";
import { startedScript } from "#adapters/startedScript.ts";
import { reportFailure } from "#reportFailure.ts";

export type ScriptServices = NodeServices.NodeServices | Scope.Scope;

type Nothing = Readonly<Record<never, never>>;

type Subcommands = readonly Command.Command.Any[];

type Provided<TSubcommands extends Subcommands> = {
	readonly [TKey in keyof TSubcommands]: [Exclude<Command.Services<TSubcommands[TKey]>, ScriptServices>] extends [never]
		? unknown
		: { readonly provideWithCommandProvide: Exclude<Command.Services<TSubcommands[TKey]>, ScriptServices> };
};

export interface ScriptOptions<TArgs extends Command.Command.Config, E, TSubcommands extends Subcommands> {
	readonly args?: TArgs;
	readonly description?: string;
	readonly run?: (args: Command.Command.Config.Infer<TArgs>) => Effect.Effect<unknown, E, ScriptServices>;
	readonly subcommands?: TSubcommands & NoInfer<Provided<TSubcommands>>;
}

export type Script<TArgs extends Command.Command.Config, E, TSubcommands extends Subcommands> = Command.Command<
	string,
	Command.Command.Config.Infer<TArgs>,
	Nothing,
	E | Command.Error<TSubcommands[number]>,
	ScriptServices
>;

export function defineScript<const TArgs extends Command.Command.Config = Nothing, E = never, const TSubcommands extends Subcommands = readonly []>(
	meta: ImportMeta,
	options: ScriptOptions<TArgs, E, TSubcommands>,
): Script<TArgs, E, TSubcommands>;
export function defineScript(
	meta: ImportMeta,
	{
		args = {},
		description,
		run,
		subcommands = [],
	}: ScriptOptions<Command.Command.Config, unknown, readonly Command.Command<string, never, unknown, unknown, ScriptServices>[]>,
): Script<Command.Command.Config, unknown, Subcommands> {
	const { name, started, version } = startedScript(meta.filename);
	const own = run === undefined ? Command.make(name, args) : Command.make(name, args, run);
	const described = description === undefined ? own : Command.withDescription(own, description);
	const command = Command.withSubcommands(described, subcommands);
	if (started) {
		const builtIns = CliConfig.defaults.builtIns.filter((flag) => version !== undefined || flag !== GlobalFlag.Version);
		NodeRuntime.runMain(
			Command.run(command, { version: version ?? "" }).pipe(
				Effect.provideService(CliConfig.CliConfig, { builtIns }),
				Effect.scoped,
				Effect.tapCause((cause) => reportFailure(name, cause)),
				Effect.provide(NodeServices.layer),
			),
			{ disableErrorReporting: true },
		);
	}
	return command;
}
