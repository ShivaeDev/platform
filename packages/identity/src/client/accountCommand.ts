import { Effect, Layer, Schema } from "effect";
import * as Atom from "effect/reactivity/Atom";
import type { AuthFailure } from "#client/AuthFailure.ts";
import { accountRefusal, type RefusedFields } from "#client/accountRefusal.ts";

const runtime = Atom.runtime(Layer.empty);

export function accountCommand<TFields extends Schema.Struct.Fields, A>(
	name: string,
	fields: TFields,
	call: (input: Schema.Struct<TFields>["Type"]) => Effect.Effect<A, AuthFailure>,
	refused: RefusedFields = {},
) {
	return {
		name: `Account.${name}`,
		payload: Schema.Struct(fields),
		run: (input: Schema.Struct<TFields>["Type"]) => Effect.mapError(call(input), accountRefusal(refused)),
		runtime,
	};
}
