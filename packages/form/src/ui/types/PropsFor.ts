import type { Types } from "effect";
import type { Start } from "#ui/types/CaseFields.ts";
import type { Choice, Constant, Defaulted, Fields, KindOf, Optional, StructOf } from "#ui/types/fieldKinds.ts";
import type { IsAny } from "#ui/types/IsAny.ts";
import type { Taken } from "#ui/types/Placed.ts";
import type { First, Recorded } from "#ui/types/Recorded.ts";
import type { Always, ByHand, Doubled, RestsIn, SaysDoubled, SaysTwice, Twice, Unsaved } from "#ui/types/Shows.ts";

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
type Held<F extends Fields, Needs> = "id" extends Needs
	? Exclude<{ [K in keyof F]: [KindOf<F[K]>] extends [never] ? never : K }[keyof F], Needs>
	: never;
type PropsOf<F extends Fields, Needs> = Types.Simplify<
	{ readonly [K in keyof F & Needs]: F[K]["Type"] } & { readonly [K in Held<F, Needs>]-?: Exclude<F[K]["Type"], undefined> | null } & {
		readonly [K in Exclude<keyof F, Held<F, Needs> | Needs>]?: Start<F[K]> | null | undefined;
	}
>;
export type PropsFor<F extends Fields, C> = PropsOf<F, Missing<F, C>> & Recorded<F, C>;
// What a record may not lack: a form shows a field that it lacks as empty, and a save would empty it for everybody or make up another. Where the
// command makes up an id, a page that hands one over changes a record. Any other id may only say what is acted on, such as a habit to skip, and
// then the fields that the view named are for a person to fill in.
export type Sure<F extends Fields, C> = {
	[K in keyof F & string]: K extends "id" | Missing<F, C> ? never : Constant<F[K]["Type"]> extends true ? never : K;
}[keyof F & string] &
	(Defaulted<F["id"]> extends true
		? string
		: [RestsIn<C>] extends [never]
			? never
			: Exclude<keyof F & string, Exclude<First<ByHand<C>>, First<RestsIn<C>>>>);
type Renamed<K> = K extends string ? `rename ${K}: a form is drawn with a ${K} of its own` : never;
export type Apart<F, X, Own extends string = never> = [keyof F & keyof X] extends [never]
	? [Taken<F, X, Own>] extends [never]
		? unknown
		: { readonly name: Renamed<Taken<F, X, Own>> }
	: { readonly "page data takes the name of a field": keyof F & keyof X };
export type Once<C> =
	true extends IsAny<Twice<C>>
		? unknown
		: [Doubled<C>] extends [never]
			? [Twice<C>] extends [never]
				? Unsaved<C> extends true
					? { readonly name: 'Nobody can save this form: end the view with save("Save")' }
					: unknown
				: { readonly name: SaysTwice<Twice<C>> }
			: { readonly name: SaysDoubled<Doubled<C>> };
