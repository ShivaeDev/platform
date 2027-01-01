import type { Types } from "effect";
import type { Start } from "#ui/types/CaseFields.ts";
import type { Choice, Constant, Defaulted, Fields, KindOf, Optional, StructOf } from "#ui/types/fieldKinds.ts";
import type { Taken } from "#ui/types/Placed.ts";
import type { First, Recorded } from "#ui/types/Recorded.ts";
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

type Missing<F extends Fields, C> = First<Exclude<Needed<F>, Always<C>>>;
// A form that starts from a record and is not told its photo looks as if there were none, and a save takes it away.
type Held<F extends Fields, Needs> = "id" extends Needs
	? Exclude<{ [K in keyof F]: [KindOf<F[K]>] extends [never] ? never : K }[keyof F], Needs>
	: never;
type PropsOf<F extends Fields, Needs> = Types.Simplify<
	{ readonly [K in keyof F & Needs]: F[K]["Type"] } & { readonly [K in Held<F, Needs>]-?: Exclude<F[K]["Type"], undefined> | null } & {
		readonly [K in Exclude<keyof F, Held<F, Needs> | Needs>]?: Start<F[K]> | null | undefined;
	}
>;
export type PropsFor<F extends Fields, C> = PropsOf<F, Missing<F, C>> & Recorded<F, C>;
type Renamed<K> = K extends string ? `rename ${K}: a form is drawn with a ${K} of its own` : never;
export type Apart<F, X, Own extends string = never> = [keyof F & keyof X] extends [never]
	? [Taken<F, X, Own>] extends [never]
		? unknown
		: { readonly name: Renamed<Taken<F, X, Own>> }
	: { readonly "page data takes the name of a field": keyof F & keyof X };
