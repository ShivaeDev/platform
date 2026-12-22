import { Effect, Option, Redacted, Schema, SchemaGetter } from "effect";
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
interface Folder {
	readonly folders: readonly Folder[];
	readonly title: string;
}
const Folder: Schema.Codec<Folder> = Schema.Struct({ folders: Schema.Array(Schema.suspend(() => Folder)), title: Schema.String });
const Declined = Schema.Struct({
	_tag: Schema.Literal("Declined"),
	amount: Schema.Finite.annotate({ sensitive: true }),
	branch: Schema.Struct({ branchName: Schema.String }).pipe(Schema.encodeKeys({ branchName: "office" })),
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
	profile: Schema.Struct({
		active: Schema.Boolean,
		closed: Schema.Null,
		kind: Schema.Literal("person"),
		manager: Schema.suspend(() => Schema.NullOr(Schema.Finite)),
		seat: Schema.Tuple([Schema.String, Schema.optionalKey(Schema.Finite)]),
		team: Schema.optionalKey(Schema.String),
	}).annotate({ sensitive: true }),
	recipient: Schema.Struct({ contact: Contact }).pipe(Schema.encodeKeys({ contact: "address" })),
	refund: Schema.Option(Schema.Struct({ sum: Schema.Finite.annotate({ sensitive: true }), when: Schema.String })),
	stop: Schema.Tuple([Schema.String, Schema.Struct({ contact: Contact })]),
	token: Schema.Finite,
	tree: Folder,
	visible: Schema.String,
});
const place = { city: "private city", street: "private street" };
const failures = {
	crash: {
		error: Schema.Struct({ message: Contact, stack: Schema.String }),
		failure: { message: "private words", stack: "Error: private words\n    at charge (/srv/charge.ts:1:1)" },
	},
	greet: { error: Schema.Struct({ contact: Schema.String }), failure: { contact: "the front desk" } },
	guests: { error: Schema.Array(Contact), failure: ["private guest", "private guest"] },
	locate: { error: OneLine, failure: place },
	mixed: { error: Schema.Union([Schema.Struct({ reason: Schema.String }), Contact]), failure: { reason: "closed" } },
	order: {
		error: Declined,
		failure: {
			_tag: "Declined",
			amount: 987_654,
			branch: { branchName: "North" },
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
			profile: { active: true, closed: null, kind: "person", manager: 12, seat: ["private seat", 7], team: "private team" },
			recipient: { contact: "private recipient" },
			refund: Option.some({ sum: 987_654, when: "tomorrow" }),
			stop: ["the north gate", { contact: "private stop" }],
			token: 987_654,
			tree: { folders: [{ folders: [], title: "leaf" }], title: "root" },
			visible: "The card was declined",
		},
	},
	sealed: { error: Schema.Union([Schema.String, Schema.Finite]).annotate({ sensitive: true }), failure: "private words" },
	tally: { error: Schema.Struct({ counts: Schema.Record(Schema.String, Schema.Finite) }), failure: { counts: { speed: 3, token: 987_654 } } },
	whisper: { error: Contact, failure: "private words" },
};
const group = RpcGroup.make(
	Rpc.make("crash", { error: failures.crash.error, success: Schema.Void }),
	Rpc.make("greet", { error: failures.greet.error, success: Schema.Void }),
	Rpc.make("locate", { error: failures.locate.error, success: Schema.Void }),
	Rpc.make("order", { error: failures.order.error, success: Schema.Void }),
	Rpc.make("guests", { error: failures.guests.error, success: Schema.Void }),
	Rpc.make("mixed", { error: failures.mixed.error, success: Schema.Void }),
	Rpc.make("sealed", { error: failures.sealed.error, success: Schema.Void }),
	Rpc.make("tally", { error: failures.tally.error, success: Schema.Void }),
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
