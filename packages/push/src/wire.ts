import { Schema } from "effect";

export const DeviceKey = Schema.String.check(Schema.isPattern(/^[A-Za-z0-9+/]{42}[AEIMQUYcgkosw048]=$/u));

const Token = Schema.String.check(Schema.isMinLength(1), Schema.isMaxLength(4096));

export const PushRegistration = Schema.Union([
	Schema.Struct({
		apns: Schema.Literals(["development", "production"]),
		key: DeviceKey,
		platform: Schema.Literal("ios"),
		// Where Apple starts a Live Activity on this iPhone. Null says that it may start none, and without the key the iPhone does not know yet,
		// so the one it told before still counts.
		starts: Schema.optionalKey(Schema.NullOr(Token)),
		token: Token,
	}),
	Schema.Struct({ key: DeviceKey, platform: Schema.Literal("android"), token: Token }),
]);
export type PushRegistration = typeof PushRegistration.Type;

export const PushRoute = Schema.String.check(Schema.isStartingWith("/"));

export const Urgency = Schema.Literals(["quiet", "urgent"]);
export type Urgency = typeof Urgency.Type;

const SealedButton = Schema.Struct({
	o: Schema.optionalKey(PushRoute),
	r: Schema.optionalKey(Schema.String),
	t: Schema.String,
});

export const SealedMessage = Schema.Struct({
	a: Schema.optionalKey(Schema.String),
	b: Schema.String,
	c: Schema.optionalKey(Schema.Array(SealedButton)),
	d: Schema.optionalKey(Schema.DateTimeUtcFromMillis),
	e: Schema.optionalKey(Schema.DateTimeUtcFromMillis),
	f: Schema.optionalKey(Schema.String),
	g: Schema.optionalKey(Schema.Number),
	h: Schema.optionalKey(Schema.String),
	i: Schema.String,
	k: Schema.optionalKey(Schema.String),
	l: Schema.optionalKey(Schema.Struct({ n: Schema.String, p: Schema.String })),
	n: Schema.optionalKey(Schema.String),
	o: Schema.optionalKey(Schema.String),
	p: Schema.optionalKey(Schema.String),
	q: Schema.optionalKey(Schema.Literal(true)),
	r: Schema.optionalKey(PushRoute),
	s: Schema.optionalKey(Schema.DateTimeUtcFromMillis),
	t: Schema.String,
	u: Schema.optionalKey(Urgency),
	x: Schema.optionalKey(Schema.String),
});
export type SealedMessage = typeof SealedMessage.Type;

export const SealedWithdrawal = Schema.Struct({ k: Schema.String, s: Schema.DateTimeUtcFromMillis, x: Schema.optionalKey(Schema.String) });
export type SealedWithdrawal = typeof SealedWithdrawal.Type;

// The Swift type of what an iPhone keeps in sight. Its attributes are b, s and t: the placeholder's body, the sealed text and the title.
export const STANDING_TYPE = "StandingNotice";

export const ANSWER_PATH = "/push/answer";

export const AnswerRequest = Schema.Struct({
	answer: Schema.String,
	button: Schema.Int,
	text: Schema.optionalKey(Schema.String),
});
export type AnswerRequest = typeof AnswerRequest.Type;

export const AnswerReply = Schema.Struct({ body: Schema.String, title: Schema.String });
export type AnswerReply = typeof AnswerReply.Type;

export const PAYLOAD_LIMIT = 4096;
