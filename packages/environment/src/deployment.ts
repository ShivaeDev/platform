import { Config, ConfigProvider, Context, Effect, Option } from "effect";

export type RuntimeMode = "deployment" | "development" | "test";

// Kits and hosts often provide a ConfigProvider built from their own record without NODE_ENV; the process that runs them still decides.
export const ProcessConfigProvider = Context.Reference<ConfigProvider.ConfigProvider>("@shivaedev/environment/ProcessConfigProvider", {
	defaultValue: () => ConfigProvider.fromEnv(),
});

const nodeEnvironment = Config.String("NODE_ENV");

// A deployment that forgets NODE_ENV or names it staging must not get development's log mailer, local traces or 127.0.0.1 defaults, so only these two names mean development.
export const runtimeMode: Config.Config<RuntimeMode> = nodeEnvironment.pipe(
	Config.option,
	Config.mapEffect((provided) =>
		Option.isSome(provided)
			? Effect.succeed(provided.value)
			: Effect.gen(function* () {
					return yield* nodeEnvironment.pipe(Config.withDefault(undefined)).parse(yield* ProcessConfigProvider);
				}),
	),
	Config.map((environment) => (environment === "development" || environment === "test" ? environment : "deployment")),
);
export const isDeployment: Config.Config<boolean> = runtimeMode.pipe(Config.map((mode) => mode === "deployment"));
