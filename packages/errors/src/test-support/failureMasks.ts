import { Effect, Redacted, Schema, SchemaGetter } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { schemaSensitiveKeys } from "#schemaSensitiveKeys.ts";

const Contact = Schema.String.annotate({ sensitive: true });
const Place = Schema.Struct({ city: Schema.String, street: Contact });
const OneLine = Place.pipe(
	Schema.encodeTo(Schema.String, {
		decode: SchemaGetter.transform((line) => ({ city: line, street: line })),
		encode: SchemaGetter.transform(({ city, street }) => `${street}, ${city}`),
	}),
);
const TwoLines = Place.pipe(
	Schema.encodeTo(Schema.Struct({ firstLine: Schema.String, secondLine: Schema.String }), {
		decode: SchemaGetter.transform(({ firstLine, secondLine }) => ({ city: secondLine, street: firstLine })),
		encode: SchemaGetter.transform(({ city, street }) => ({ firstLine: street, secondLine: city })),
	}),
);
const Declined = Schema.Struct({
	_tag: Schema.Literal("Declined"),
	amount: Schema.Finite.annotate({ sensitive: true }),
	codes: Schema.Array(Schema.RedactedFromValue(Schema.String)),
	contact: Contact,
	customer: Schema.Struct({ customerRef: Schema.String }).pipe(Schema.encodeKeys({ customerRef: "reference" })),
	delivery: TwoLines,
	labels: Schema.Record(Schema.String, Contact),
	login: Schema.Struct({ password: Schema.String }).pipe(Schema.encodeKeys({ password: "phrase" })),
	nickname: Schema.String.check(Schema.isMinLength(1)).annotate({ sensitive: true }),
	notes: Schema.Array(Schema.Union([Schema.String, Schema.suspend(() => Schema.Struct({ aside: Schema.String.annotateKey({ sensitive: true }) }))])),
	phone: Schema.String.check(Schema.isMinLength(1).annotate({ sensitive: true }).and(Schema.isMaxLength(20))),
	pickup: OneLine,
	recipient: Schema.Struct({ contact: Contact }).pipe(Schema.encodeKeys({ contact: "address" })),
	visible: Schema.String,
});
const place = { city: "private city", street: "private street" };
const failures = {
	crash: {
		error: Schema.Struct({ message: Contact, stack: Schema.String }),
		failure: { message: "private words", stack: "Error: private words\n    at charge (/srv/charge.ts:1:1)" },
	},
	greet: { error: Schema.Struct({ contact: Schema.String }), failure: { contact: "the front desk" } },
	locate: { error: OneLine, failure: place },
	order: {
		error: Declined,
		failure: {
			_tag: "Declined",
			amount: 987_654,
			codes: [Redacted.make("private code")],
			contact: "private contact",
			customer: { customerRef: "private reference" },
			delivery: place,
			labels: { door: "private label" },
			login: { password: "private phrase" },
			nickname: "private nickname",
			notes: ["ring twice", { aside: "private aside" }],
			phone: "private phone",
			pickup: place,
			recipient: { contact: "private recipient" },
			visible: "The card was declined",
		},
	},
	whisper: { error: Contact, failure: "private words" },
};
const group = RpcGroup.make(
	Rpc.make("crash", { error: failures.crash.error, success: Schema.Void }),
	Rpc.make("greet", { error: failures.greet.error, success: Schema.Void }),
	Rpc.make("locate", { error: failures.locate.error, success: Schema.Void }),
	Rpc.make("order", { error: failures.order.error, success: Schema.Void }),
	Rpc.make("whisper", { defect: Schema.Unknown.annotate({ sensitive: true }), error: failures.whisper.error, success: Schema.Void }),
);
const policy = schemaSensitiveKeys(group, ["customerRef"]);

export const failureMasks = storyKit({
	create: () => ({}),
	name: "RPC failure masks",
	stages: [],
	verbs: (_state, story) => ({
		dies: (method: keyof typeof failures, defect: unknown) => {
			story.tell(`${method} dies and its encoded defect passes the policy of its RPC group`);
			return Effect.map(policy, ({ redactFailure }) => redactFailure(method, "Die", defect));
		},
		fails: (method: keyof typeof failures) => {
			story.tell(`${method} fails and its encoded failure passes the policy of its RPC group, whose application lists customerRef`);
			const { error, failure } = failures[method];
			return Effect.flatMap(policy, ({ redactFailure }) =>
				Effect.map(Schema.encodeUnknownEffect(Schema.toCodecJson(Schema.make<Schema.Codec<unknown>>(error.ast)))(failure), (encoded) =>
					redactFailure(method, "Fail", encoded),
				),
			);
		},
		maskedInLogs: (method: keyof typeof failures, names: readonly string[]) => Effect.map(policy, ({ forRpc }) => names.filter(forRpc(method))),
	}),
});
