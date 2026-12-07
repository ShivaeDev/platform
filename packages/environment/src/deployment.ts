import { Config } from "effect";

export type RuntimeMode = "deployment" | "development" | "test";

// A deployment that forgets NODE_ENV or names it staging must not get development's log mailer, local traces or 127.0.0.1 defaults, so only these two names mean development.
export function runtimeModeOf(nodeEnvironment: string | undefined): RuntimeMode {
	return nodeEnvironment === "development" || nodeEnvironment === "test" ? nodeEnvironment : "deployment";
}

export const runtimeMode: Config.Config<RuntimeMode> = Config.String("NODE_ENV").pipe(Config.withDefault(undefined), Config.map(runtimeModeOf));
export const isDevelopment: Config.Config<boolean> = runtimeMode.pipe(Config.map((mode) => mode !== "deployment"));
export const isDeployment: Config.Config<boolean> = isDevelopment.pipe(Config.map((development) => !development));
