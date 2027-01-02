import { Option, Schema, type SchemaAST } from "effect";
import { TypedMoment } from "#ui/schema/moment.ts";

type Turn = (value: unknown) => Option.Option<unknown>;

export interface Kept {
	readonly from: Turn;
	readonly to: Turn;
}

export function isString(value: unknown): value is string {
	return typeof value === "string";
}

export function asItIs(fits: (value: unknown) => boolean): Kept {
	const turn = Option.liftPredicate(fits);
	return { from: turn, to: turn };
}

export function asJson(ast: SchemaAST.AST): Kept {
	const codec = Schema.toCodecJson(Schema.toType(Schema.make<Schema.Codec<unknown>>(ast)));
	return { from: Schema.decodeUnknownOption(codec), to: Schema.encodeUnknownOption(codec) };
}

export function asMoment(picked: Kept): Kept {
	const typed = Option.liftPredicate(Schema.is(TypedMoment));
	return {
		from: (value) => Option.orElse(typed(value), () => picked.from(value)),
		to: (value) => Option.orElse(typed(value), () => picked.to(value)),
	};
}
