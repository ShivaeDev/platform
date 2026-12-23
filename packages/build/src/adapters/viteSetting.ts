import { type Config, ConfigProvider, Effect } from "effect";

export function viteSetting<T>(config: Config.Config<T>): T {
	return Effect.runSync(config.parse(ConfigProvider.fromEnv()));
}
