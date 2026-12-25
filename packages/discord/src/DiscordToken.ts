import { Config, Context, Layer, Redacted } from "effect";

// Discord refuses a token with the space or line break that copying it into a settings page can add.
function trimmed(token: Redacted.Redacted<string>) {
	return Redacted.make(Redacted.value(token).trim());
}

export class DiscordToken extends Context.Service<DiscordToken, Redacted.Redacted<string>>()("@shivaedev/discord/DiscordToken") {
	static readonly layer = (config: Config.Config<Redacted.Redacted<string>> = Config.Redacted("DISCORD_TOKEN")) =>
		Layer.effect(DiscordToken)(Config.map(config, trimmed));
}
