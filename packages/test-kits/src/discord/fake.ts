import { Effect } from "effect";
import { discordGateway } from "#discord/adapters/gateway.ts";
import { discordRest } from "#discord/rest.ts";

export const fakeDiscord = Effect.fnUntraced(function* () {
	const rest = yield* discordRest();
	return { gateway: yield* discordGateway(rest.bot), ...rest };
});
