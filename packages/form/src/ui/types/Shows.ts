import type { View } from "effect/ui";

// A piece leaves the path of its field in the view's type, the way a component leaves the services it needs.
export interface Shows<out P extends string> {
	readonly "~shows": P;
}

export type Itself = "saves by itself";

export type ShownIn<R> = 0 extends 1 & R ? never : R extends Shows<infer P> ? P : never;
export type Left<C> = Exclude<View.Requirements<C>, Shows<string>>;
export type Piece<P extends string, R = never> = View.BuilderRef<never, Shows<P> | R>;

type Nothing = false | null | undefined | "" | 0;
type Sure<E> = (E extends unknown ? (path: ShownIn<View.Requirements<E>>) => void : never) extends (path: infer P) => void ? P : never;
type InTuple<C> = C extends readonly [infer First, ...infer Rest]
	? Sure<First> | InTuple<Rest>
	: C extends readonly [...infer Rest, infer Last]
		? InTuple<Rest> | Sure<Last>
		: never;

// The fields that a view draws whatever happens. One behind a condition is not among them.
export type Always<C> = C extends readonly unknown[]
	? number extends C["length"]
		? C extends readonly [unknown, ...unknown[]] | readonly [...unknown[], unknown]
			? InTuple<C>
			: [Extract<C[number], Nothing>] extends [never]
				? ShownIn<View.Requirements<C[number]>>
				: never
		: InTuple<C>
	: Sure<C>;
