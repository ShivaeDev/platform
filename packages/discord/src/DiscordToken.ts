import { Config, Context, Layer, type Redacted } from "effect";

export class DiscordToken extends Context.Service<DiscordToken, Redacted.Redacted<string>>()("@shivaedev/discord/DiscordToken") {
	static readonly layer = (config: Config.Config<Redacted.Redacted<string>> = Config.Redacted("DISCORD_TOKEN")) => Layer.effect(DiscordToken)(config);
}
