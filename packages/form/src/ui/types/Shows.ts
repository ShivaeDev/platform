import type { View } from "effect/ui";
import type { IsAny } from "#ui/types/IsAny.ts";

// A piece leaves the path of its field in the view's type, the way a component leaves the services it needs.
export interface Shows<out P extends string> {
	readonly "~shows": P;
}

export type Itself = "saves by itself";
export type Saves = "saves";

export type ShownIn<R> = 0 extends 1 & R ? never : R extends Shows<infer P> ? P : never;
export type Left<C> = Exclude<View.Requirements<C>, Shows<string>>;
export type Piece<P extends string, R = never> = View.BuilderRef<never, Shows<P> | R>;

export type Nothing = false | null | undefined | "" | 0;
type Sure<E> = (E extends unknown ? (path: ShownIn<View.Requirements<E>>) => void : never) extends (path: infer P) => void ? P : never;
type InTuple<C> = C extends readonly [infer First, ...infer Rest]
	? Sure<First> | InTuple<Rest>
	: C extends readonly [...infer Rest, infer Last]
		? InTuple<Rest> | Sure<Last>
		: never;

type Surely<C> = [C] extends [readonly unknown[]]
	? number extends C["length"]
		? C extends readonly [unknown, ...unknown[]] | readonly [...unknown[], unknown]
			? InTuple<C>
			: [Extract<C[number], Nothing>] extends [never]
				? ShownIn<View.Requirements<C[number]>>
				: never
		: InTuple<C>
	: Sure<C>;

// What `rest` draws has a mark, because it draws a field as well while a condition keeps that field's own place empty.
export type ByRest<P extends string> = `rest of ${P}`;
export type InRest<P extends string> = `in rest ${P}`;
type Unmarked<P> = P extends InRest<infer Name> ? Unmarked<Name> : P extends ByRest<infer Name> ? Name : P;
type Unnamed = ByRest<string> | InRest<ByRest<string>>;
export type Always<C> = Unmarked<Surely<C>>;

export type Each<C> = C extends readonly unknown[] ? C[number] : C;
type Shown<C> = ShownIn<View.Requirements<Each<C>>>;
type Sometimes<P extends string> = `sometimes ${P}`;
export type Around<C> = Extract<Surely<C>, string> | Sometimes<Exclude<Shown<C>, Surely<C>>>;
type Hidden<C> =
	| Exclude<Shown<C>, InRest<string> | Surely<C> | ByRest<string> | Sometimes<string>>
	| (Shown<C> extends infer P ? (P extends Sometimes<infer Name> ? Name : never) : never);
export type ByHand<C> = true extends IsAny<Each<C>> | IsAny<View.Requirements<Each<C>>> ? never : Unmarked<Exclude<Shown<C>, Unnamed>>;
export type RestsIn<C> = true extends IsAny<Each<C>> | IsAny<View.Requirements<Each<C>>> ? never : Unmarked<Extract<Shown<C>, Unnamed>>;
export type Twice<C> = true extends IsAny<Each<C>> | IsAny<View.Requirements<Each<C>>> ? never : Extract<Hidden<C>, RestsIn<C>>;
type Inner<P> = P extends InRest<string> ? Unmarked<P> | Sometimes<Unmarked<P> & string> : never;
export type Doubled<C> = true extends IsAny<Each<C>> | IsAny<View.Requirements<Each<C>>> ? never : Extract<Shown<C>, Inner<Shown<C>>>;
export type Unsaved<C> = true extends IsAny<Each<C>> | IsAny<View.Requirements<Each<C>>>
	? false
	: [Extract<Shown<C>, Itself | Saves | Sometimes<Itself | Saves>>] extends [never]
		? true
		: false;
export type SaysDoubled<P extends string> = `${P} would stand there twice: say it in rest({ … }) or outside of it`;
export type SaysTwice<P extends string> =
	`${P} is there only sometimes, and rest draws it the rest of the time: write rest({ ${P extends `${infer Name}.${string}` ? Name : P}: … && fields.${P}(…) })`;
