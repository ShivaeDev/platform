import type { FakeHttpReply, FakeHttpRequest } from "@shivaedev/test-story/server/fakeHttpService.ts";
import type { DiscordMessage } from "#discord/messages.ts";
import { bounded, invalidForm, snowflakeOrder } from "#discord/replies.ts";

export function messagePage(messages: Iterable<DiscordMessage>, request: FakeHttpRequest): FakeHttpReply {
	const limit = bounded(request.query, "limit", 50, 100);
	const after = request.query.get("after");
	const before = request.query.get("before");
	const channel = [...messages]
		.filter((message) => message.channel_id === request.params.channel)
		.filter((message) => (after === null || snowflakeOrder(message.id, after) > 0) && (before === null || snowflakeOrder(message.id, before) < 0))
		.sort((left, right) => snowflakeOrder(right.id, left.id));
	if (limit === undefined) {
		return invalidForm();
	}
	return { body: after === null ? channel.slice(0, limit) : channel.slice(-limit) };
}
