import type { Types } from "effect";
import type { Choice, Constant, Defaulted, Fields, KindOf, Optional, StructOf } from "#ui/types/fieldKinds.ts";
import type { Always } from "#ui/types/Shows.ts";

// A choice with a default is still a decision, so a form that doesn't show it says so. A made up id or number is not.
export type Needed<F extends Fields, P extends string = ""> = {
	[K in keyof F & string]: Optional<F[K]> extends true
		? never
		: Constant<F[K]["Type"]> extends true
			? never
			: [Defaulted<F[K]>, [F[K]["Type"]] extends [number] ? true : Choice<F[K]["Type"]>] extends [true, false]
				? never
				: [StructOf<F[K]>] extends [never]
					? `${P}${K}`
					: Needed<StructOf<F[K]>, `${P}${K}.`>;
}[keyof F & string];

type First<P> = P extends `${infer Name}.${string}` ? Name : P;
export type Missing<F extends Fields, C> = First<Exclude<Needed<F>, Always<C>>>;
// A form that starts from a record and is not told its photo looks as if there were none, and a save takes it away.
type Held<F extends Fields, Needs> = "id" extends Needs
	? Exclude<{ [K in keyof F]: [KindOf<F[K]>] extends [never] ? never : K }[keyof F], Needs>
	: never;
export type PropsOf<F extends Fields, Needs> = Types.Simplify<
	{ readonly [K in keyof F & Needs]: F[K]["Type"] } & { readonly [K in Held<F, Needs>]-?: Exclude<F[K]["Type"], undefined> | null } & {
		readonly [K in Exclude<keyof F, Held<F, Needs> | Needs>]?: F[K]["Type"] | null | undefined;
	}
>;
export type Apart<F, X> = [keyof F & keyof X] extends [never] ? unknown : { readonly "page data takes the name of a field": keyof F & keyof X };
