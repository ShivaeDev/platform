import { DateTime, Effect } from "effect";
import { SecureRandom } from "effect/crypto";
import * as Base64Url from "effect/encoding/Base64Url";
import { type PushMessage, type Sealing, type ShownLook, sealedMessageOf } from "#server/PushMessage.ts";
import { type Placeholder, payloadBytes } from "#server/payloads.ts";
import { sealedLength, sealedPlaintext } from "#server/seal.ts";
import { shortened } from "#server/shortened.ts";
import { PAYLOAD_LIMIT } from "#wire.ts";

const ANSWER_TOKEN_BYTES = 32;
const MOST_BUTTONS = 3;
export const ANSWER_LIFETIME = "7 days";

interface Text {
	readonly body: string;
	readonly title: string;
}

// One message as each phone of the person gets it, before it is sealed for them, with its text cut to what fits.
export const composed = Effect.fn("Push.composed")(function* (
	message: PushMessage<unknown, ShownLook>,
	placeholder: Placeholder,
	kind: Pick<Sealing, "kind" | "label" | "silent" | "sound" | "urgency">,
) {
	const random = yield* SecureRandom.SecureRandom;
	const id = yield* random.uuidV4();
	const { buttons = [] } = message;
	if (buttons.length > MOST_BUTTONS) {
		return yield* Effect.die(`A push message has ${buttons.length} buttons, and Android draws only the first ${MOST_BUTTONS}`);
	}
	const answers = buttons.some(({ opens }) => opens === undefined);
	const answerToken = answers ? Base64Url.encode(yield* random.randomBytes(ANSWER_TOKEN_BYTES)) : undefined;
	const now = yield* DateTime.now;
	const lifetime = message.lifetime ?? (answers ? ANSWER_LIFETIME : undefined);
	const expiresAt = lifetime === undefined ? undefined : DateTime.addDuration(now, lifetime);
	function plaintextOf(text: Text) {
		return sealedPlaintext(sealedMessageOf({ ...message, ...text }, { ...kind, answerToken, expiresAt, id, sentAt: now }));
	}
	function fits(text: Text) {
		return payloadBytes(sealedLength(plaintextOf(text).length), placeholder, message.stays ?? false) <= PAYLOAD_LIMIT;
	}
	const body = shortened(message.body, (shorter) => fits({ body: shorter, title: message.title }));
	const title = shortened(message.title, (shorter) => fits({ body, title: shorter }));
	if (!fits({ body, title })) {
		return yield* Effect.die("A push message does not fit into 4096 bytes even without its text. Shorten its route, its buttons or the placeholder.");
	}
	return { answerToken, expiresAt, id, now, plaintext: plaintextOf({ body, title }) };
});
