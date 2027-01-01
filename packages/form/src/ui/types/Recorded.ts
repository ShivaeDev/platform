import type { View } from "effect/ui";
import type { Constant, Fields, Optional } from "#ui/types/fieldKinds.ts";
import type { Always, Itself, ShownIn } from "#ui/types/Shows.ts";

export type First<P> = P extends `${infer Name}.${string}` ? Name : P;

// A form that saves by itself changes a record that is there. Without one it would save the first field beside empty ones, and the next as another.
type Whole<F extends Fields, C> = {
	[K in keyof F & string]: Optional<F[K]> extends true ? never : Constant<F[K]["Type"]> extends true ? never : K;
}[keyof F & string] &
	(C extends readonly unknown[] ? (Itself extends ShownIn<View.Requirements<C[number]>> ? string : never) : never);
export type Recorded<F extends Fields, C, W extends string = Whole<F, C>> = [W] extends [never]
	? unknown
	: { readonly [K in Extract<Exclude<W, First<Always<C>>>, keyof F>]: F[K]["Type"] } & {
			readonly [K in Extract<W, keyof F & First<Always<C>>>]: F[K]["Type"] | null | undefined;
		};
