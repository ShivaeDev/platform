import { Config, Context, Layer, type Redacted } from "effect";

export class DiscordToken extends Context.Service<DiscordToken, Redacted.Redacted<string>>()("@shivaedev/discord/DiscordToken") {
	static readonly fromEnv = Layer.effect(DiscordToken)(Config.Redacted("DISCORD_TOKEN"));
}
