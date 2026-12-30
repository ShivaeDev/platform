import { Schema } from "effect";

// A device key is 32 random bytes in standard base64, which is always 44 characters ending in one "=".
export const DeviceKey = Schema.String.check(Schema.isPattern(/^[A-Za-z0-9+/]{42}[AEIMQUYcgkosw048]=$/u));

const Token = Schema.String.check(Schema.isMinLength(1), Schema.isMaxLength(4096));

export const PushRegistration = Schema.Union([
	Schema.Struct({ apns: Schema.Literals(["development", "production"]), key: DeviceKey, platform: Schema.Literal("ios"), token: Token }),
	Schema.Struct({ key: DeviceKey, platform: Schema.Literal("android"), token: Token }),
]);
export type PushRegistration = typeof PushRegistration.Type;

export const PushRoute = Schema.String.check(Schema.isStartingWith("/"));

// The text inside the seal. The keys are one letter long so the sealed text fits the providers' 4 KB payloads.
export const SealedMessage = Schema.Struct({
	a: Schema.optionalKey(Schema.String),
	b: Schema.String,
	c: Schema.optionalKey(Schema.String),
	e: Schema.optionalKey(Schema.DateTimeUtcFromMillis),
	h: Schema.optionalKey(Schema.String),
	i: Schema.String,
	k: Schema.optionalKey(Schema.String),
	n: Schema.optionalKey(Schema.String),
	r: Schema.optionalKey(PushRoute),
	s: Schema.optionalKey(Schema.DateTimeUtcFromMillis),
	t: Schema.String,
});
export type SealedMessage = typeof SealedMessage.Type;

export const SealedWithdrawal = Schema.Struct({ k: Schema.String, s: Schema.DateTimeUtcFromMillis });
export type SealedWithdrawal = typeof SealedWithdrawal.Type;

export const ANSWER_PATH = "/push/answer";

export const AnswerRequest = Schema.Struct({ action: Schema.String.check(Schema.isMinLength(1)), answer: Schema.String });
export type AnswerRequest = typeof AnswerRequest.Type;

export const AnswerReply = Schema.Struct({ body: Schema.String, title: Schema.String });
export type AnswerReply = typeof AnswerReply.Type;

export const PAYLOAD_LIMIT = 4096;
