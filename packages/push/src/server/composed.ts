import { DateTime, Effect } from "effect";
import { SecureRandom } from "effect/crypto";
import * as Base64Url from "effect/encoding/Base64Url";
import type { AnyButton, Lifetime, Message } from "#server/PushMessage.ts";
import { type Placeholder, payloadBytes } from "#server/payloads.ts";
import { sealedLength, sealedPlaintext } from "#server/seal.ts";
import { type Sealing, sealedMessageOf } from "#server/sealedMessageOf.ts";
import { shortened } from "#server/shortened.ts";
import { PAYLOAD_LIMIT } from "#wire.ts";

const ANSWER_TOKEN_BYTES = 32;
const MOST_BUTTONS = 3;
const LINE_BYTES = 200;
const ANSWER_LIFETIME = "7 days";

function line(text: string): string {
	return shortened(text, (shorter) => new TextEncoder().encode(shorter).length <= LINE_BYTES);
}

// A phone draws each of these on a line or two, and the body gets the room that they leave.
function inLines({ buttons, from, stays, title, ...message }: Message<AnyButton, string>): Message<AnyButton, string> {
	return {
		...message,
		buttons: buttons?.map((button) => ({
			...button,
			title: line(button.title),
			...(button.reply === undefined ? {} : { reply: line(button.reply) }),
		})),
		from: from === undefined ? undefined : line(from),
		stays: stays?.chip === undefined ? stays : { ...stays, chip: line(stays.chip) },
		title: line(title),
	};
}

function endOf(now: DateTime.Utc, lifetime: Lifetime) {
	return DateTime.isDateTime(lifetime) ? lifetime : DateTime.addDuration(now, lifetime);
}

export const composed = Effect.fn("Push.composed")(function* (
	whole: Message<AnyButton, string>,
	placeholder: Placeholder,
	kind: Pick<Sealing, "kind" | "label" | "silent" | "sound" | "urgency">,
) {
	const random = yield* SecureRandom.SecureRandom;
	const id = yield* random.uuidV4();
	const message = inLines(whole);
	const { buttons = [], stays } = message;
	if (buttons.length > MOST_BUTTONS) {
		return yield* Effect.die(`A push message has ${buttons.length} buttons, and Android draws only the first ${MOST_BUTTONS}`);
	}
	const answers = buttons.some(({ opens }) => opens === undefined);
	const answerToken = answers ? Base64Url.encode(yield* random.randomBytes(ANSWER_TOKEN_BYTES)) : undefined;
	const now = yield* DateTime.now;
	const week = DateTime.addDuration(now, ANSWER_LIFETIME);
	const lifetime = stays?.lifetime ?? message.lifetime ?? (answers ? week : undefined);
	const expiresAt = lifetime === undefined ? undefined : endOf(now, lifetime);
	// A message may arrive at the very end of its lifetime, and what stands asks nothing once it is gone.
	const answersUntil = stays === undefined ? DateTime.max(week, expiresAt ?? week) : (expiresAt ?? week);
	function plaintextOf(text: string) {
		return sealedPlaintext(sealedMessageOf({ ...message, body: text }, { ...kind, answerToken, expiresAt, id, sentAt: now }));
	}
	function fits(text: string) {
		return payloadBytes(sealedLength(plaintextOf(text).length), placeholder, stays !== undefined) <= PAYLOAD_LIMIT;
	}
	const body = shortened(message.body, fits);
	if (!fits(body)) {
		return yield* Effect.die("A push message does not fit into 4096 bytes even without its text. Shorten its routes, its key or the placeholder.");
	}
	return { answersUntil, answerToken, expiresAt, id, now, plaintext: plaintextOf(body) };
});
