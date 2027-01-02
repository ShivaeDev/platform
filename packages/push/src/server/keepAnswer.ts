import { DateTime, Effect } from "effect";
import { answerId } from "#server/answerId.ts";
import type { Answering } from "#server/answering.ts";
import type { composed } from "#server/composed.ts";
import { PushAnswers } from "#server/PushAnswers.ts";
import type { AnyButton, Message } from "#server/PushMessage.ts";

interface Sent {
	readonly kind: string;
	readonly message: Message<AnyButton, string>;
	readonly owner: string;
}

export const keepAnswer = Effect.fn("Push.keepAnswer")(function* (
	{ encode }: Answering,
	{ kind, message: { buttons = [], stays }, owner }: Sent,
	{ answersUntil, answerToken, now }: Pick<Effect.Success<ReturnType<typeof composed>>, "answersUntil" | "answerToken" | "now">,
) {
	const kept = yield* PushAnswers;
	yield* kept.delete({ expiresAt: { lte: DateTime.toDateUtc(now) }, owner });
	if (answerToken === undefined) {
		return;
	}
	yield* kept.insertVoid({
		data: yield* encode(buttons),
		expiresAt: DateTime.toDateUtc(answersUntil),
		id: yield* answerId(answerToken),
		key: stays === undefined ? null : (stays.key ?? ""),
		kind: stays === undefined ? null : kind,
		owner,
		usedAt: null,
	});
});
