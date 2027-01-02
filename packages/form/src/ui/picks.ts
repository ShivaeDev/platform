import type { Schema } from "effect";
import type { From } from "#ui/from.ts";
import { brandOf } from "#ui/schema/brands.ts";
import type { BrandOf } from "#ui/types/BrandOf.ts";

export interface Picks<out K extends string, out R = never> {
	readonly "~needs"?: R;
	readonly brand: K;
	readonly from: () => From<unknown, unknown>;
}

// How a person picks one of a kind, such as a client, said once for every form.
export function picks<S extends Schema.Top, R>(
	schema: S & ([BrandOf<S["Type"]>] extends [never] ? 'Give it a brand first: Schema.String.pipe(Schema.brand("ClientId"))' : unknown),
	from: () => From<S["Type"], R>,
): Picks<BrandOf<S["Type"]>, R>;
export function picks(schema: unknown, from: () => From<unknown, unknown>): Picks<string, unknown> {
	return { brand: brandOf(schema) ?? "", from };
}
