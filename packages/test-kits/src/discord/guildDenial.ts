import { Effect } from "effect";
import type { FakeHttpRequest, FakeHttpRoute } from "@shivaedev/test-story/server/fakeHttpService.ts";
import type { DiscordDirectory } from "#discord/directory.ts";
import { MISSING_ACCESS } from "#discord/replies.ts";

export function guildDenial(directory: DiscordDirectory) {
	const denials = new Set<string | undefined>();
	// Asked on each request, so the denial also covers a channel or thread the story adds after it.
	function guildOf({ params }: FakeHttpRequest) {
		const channel = params.channel ?? "";
		return params.guild ?? directory.channels.get(channel)?.guild ?? directory.threads.get(channel)?.guild;
	}
	function guarded(route: FakeHttpRoute): FakeHttpRoute {
		const { reply } = route;
		return {
			...route,
			reply: (request) => (denials.has(guildOf(request)) ? MISSING_ACCESS : reply(request)),
		};
	}
	return {
		denyGuild: (guild: string) =>
			Effect.sync(() => {
				denials.add(guild);
				return { lift: Effect.sync(() => void denials.delete(guild)) };
			}),
		guarded,
	};
}
