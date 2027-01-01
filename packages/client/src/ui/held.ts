import { Schema } from "effect";
import { RememberedSession } from "@shivaedev/identity/client/SessionMemory.ts";
import { trusted } from "@shivaedev/kit/adapters/trusted.ts";
import { inThisPage } from "#adapters/inThisPage.ts";
import type { State } from "#ui/steps.ts";

const Shown = Schema.Record(Schema.String, Schema.Any);
// What only a whole page has.
const Standing = Schema.Struct({ session: Schema.NullOr(RememberedSession) });
export type Standing = typeof Standing.Type;

export function heldFor(state: State) {
	return Schema.Struct({
		asked: Schema.Boolean,
		before: inThisPage(Schema.NullOr(Shown), () => null),
		me: Schema.String,
		read: inThisPage(Schema.UndefinedOr(Shown), () => undefined),
		state: inThisPage(Shown, () => state),
	});
}

export function placedWith<TProps extends object>(given: Schema.Codec<TProps, unknown>) {
	return Schema.Struct({
		at: inThisPage(Schema.UndefinedOr(Standing), () => undefined),
		framed: Schema.Boolean,
		given: inThisPage(given, () => trusted<TProps>({})),
	});
}
