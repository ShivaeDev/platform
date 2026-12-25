import { Context } from "effect";

export const DiscordConfig = Context.Reference<{ readonly apiUrl: string }>("@shivaedev/discord/DiscordConfig", {
	defaultValue: () => ({ apiUrl: "https://discord.com/api/v10" }),
});
