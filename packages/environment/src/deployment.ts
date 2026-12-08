import { Config, ConfigProvider, Context, Effect } from "effect";

export type RuntimeMode = "deployment" | "development" | "test";

// NODE_ENV describes the process, not the application's configuration, so it has one source that a host's or kit's ConfigProvider cannot shadow.
export const ProcessConfigProvider = Context.Reference<ConfigProvider.ConfigProvider>("@shivaedev/environment/ProcessConfigProvider", {
	defaultValue: () => ConfigProvider.fromEnv(),
});

const nodeEnvironment = Config.String("NODE_ENV").pipe(Config.withDefault(undefined));

// A deployment that forgets NODE_ENV or names it staging must not get development's log mailer, local traces or 127.0.0.1 defaults, so only these two names mean development.
export const runtimeMode: Config.Config<RuntimeMode> = Config.succeed(undefined).pipe(
	Config.mapEffect(() =>
		Effect.gen(function* () {
			return yield* nodeEnvironment.parse(yield* ProcessConfigProvider);
		}),
	),
	Config.map((environment) => (environment === "development" || environment === "test" ? environment : "deployment")),
);
export const isDeployment: Config.Config<boolean> = runtimeMode.pipe(Config.map((mode) => mode === "deployment"));
