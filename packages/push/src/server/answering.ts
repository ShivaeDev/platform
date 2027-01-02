import { Effect, Option, Record, Schema, Struct } from "effect";
import type { AnyButton } from "#server/PushMessage.ts";

// The empty string and the zero keep the words of an answer from widening to string before TypeScript knows the schema.
type Literal = "" | 0 | boolean | null | (number & {}) | (string & {});
interface Fields {
	readonly [key: string]: Fields | Literal | object | undefined;
}
export type AnyAnswer = Fields & { readonly _tag: "" | (string & {}) };
type Case = Schema.ConstraintCodec<AnyAnswer, unknown, never, never> & {
	readonly fields: Readonly<Record<string, Schema.ConstraintCodec<unknown, unknown, never, never>>>;
};

export type AnswerSchema = Schema.ConstraintCodec<AnyAnswer, unknown, never, never> & { readonly cases: Readonly<Record<string, Case>> };

export const NoAnswers = Schema.TaggedUnion({});

const Stored = Schema.fromJsonString(Schema.Array(Schema.NullOr(Schema.JsonObject)));
const encodeStored = Schema.encodeEffect(Stored);
const decodeStored = Schema.decodeEffect(Stored);
const toStored = Schema.decodeUnknownEffect(Schema.JsonObject);

const isAnswer = Schema.is(Schema.Struct({ _tag: Schema.String }));

export function answering(answers: AnswerSchema) {
	const encoders = Record.map(answers.cases, (each) => ({
		replies: Schema.encodeUnknownEffect(Schema.toCodecJson(Schema.Struct(Struct.omit(each.fields, ["text"])))),
		whole: Schema.encodeUnknownEffect(Schema.toCodecJson(each)),
	}));
	const decode = Schema.decodeUnknownEffect(Schema.toCodecJson(answers));
	const encodeButton = Effect.fnUntraced(function* ({ answer, reply }: AnyButton) {
		const encoder = isAnswer(answer) ? encoders[answer._tag] : undefined;
		return encoder === undefined ? null : yield* Effect.flatMap(encoder[reply === undefined ? "whole" : "replies"](answer), toStored);
	});
	return {
		encode: (buttons: readonly AnyButton[]) => Effect.flatMap(Effect.forEach(buttons, encodeButton), encodeStored),
		// None for a button that only opens the app, and for an answer that the app knew when it sent the message and does not know any more.
		pressed: Effect.fnUntraced(function* (data: string, button: number, text: string | undefined) {
			const stored = Option.getOrUndefined(yield* Effect.option(decodeStored(data)))?.[button];
			return stored === undefined || stored === null ? Option.none<AnyAnswer>() : yield* Effect.option(decode({ text, ...stored }));
		}),
	};
}
export type Answering = ReturnType<typeof answering>;
