import { type Effect, type Layer, type Redacted, Schema, type Types } from "effect";
import { Component, type View } from "effect/ui";
import { Html } from "effect/ui/html";
import { Events, formCore, Record as Props } from "#effectui/form/formCore.ts";
import { alert, controls, leftover, pieces } from "#effectui/form/pieces.ts";

type Fields = Schema.Struct.Fields;
interface CommandOf<F extends Fields, A, R> {
	readonly name: string;
	readonly payload: Schema.Struct<F>;
	readonly run: (input: Schema.Struct.Type<F>) => Effect.Effect<A, unknown, R>;
}
export type Core = ReturnType<typeof formCore<never>>;

// A piece leaves the path of its field in the view's type, the way a component leaves the services it needs.
export interface Shows<out P extends string> {
	readonly "~shows": P;
}
type ShownIn<R> = 0 extends 1 & R ? never : R extends Shows<infer P> ? P : never;
type Left<C> = Exclude<View.Requirements<C>, Shows<string>>;
type Piece<M, P extends string, R = never> = View.Element<M, Shows<P> | R>;

type Value<T> = NonNullable<T>;
type IsUnion<T, U = T> = [T] extends [never] ? false : T extends unknown ? ([U] extends [T] ? false : true) : never;
type Key = string | number;
type Fixed<T> = [T] extends [Key] ? (Record<never, never> extends Record<T, 1> ? false : true) : false;
type Constant<T> = IsUnion<T> extends true ? false : [T] extends [boolean] ? true : Fixed<T>;
type IsText<T> = [T] extends [Key] ? (Fixed<T> extends true ? false : true) : [T] extends [Redacted.Redacted<string>] ? true : false;

type Bare<S> = S extends { readonly schema: infer Inner } ? Bare<Inner> : S;
type Optional<S> = S extends { readonly "~type.optionality": "optional" } ? true : false;
type Defaulted<S> = S extends { readonly "~type.constructor.default": "with-default" } ? true : false;
type StructOf<S> = Optional<S> extends true ? never : Bare<S> extends Schema.Struct<infer F extends Fields> ? F : never;
type ItemOf<S> =
	Optional<S> extends true ? never : Bare<S> extends Schema.$Array<infer Item> ? (IsText<Item["Type"]> extends true ? Item["Type"] : never) : never;
type MembersOf<S> =
	Optional<S> extends true
		? never
		: Bare<S> extends { readonly members: readonly (infer Member)[] }
			? Member
			: Bare<S> extends { readonly cases: infer C }
				? C[keyof C]
				: never;
type TagOf<Member> = { [K in keyof AnyFields<Member>]: SomeOpen<Member, K> extends false ? K : never }[keyof AnyFields<Member>] & string;
type AnyFields<Member> = (Member extends unknown ? (fields: StructOf<Member>) => void : never) extends (fields: infer All) => void ? All : never;
type SomeOpen<Member, K> = Member extends unknown
	? K extends keyof StructOf<Member>
		? Constant<StructOf<Member>[K]["Type"]> extends true
			? false
			: true
		: true
	: never;
type CaseOf<Member, Tag extends string, V> = Member extends unknown
	? StructOf<Member>[Tag]["Type"] extends V
		? Omit<StructOf<Member>, Tag>
		: never
	: never;
type CaseNames<S> = {
	[Tag in TagOf<MembersOf<S>>]: MembersOf<S> extends infer M ? (M extends unknown ? StructOf<M>[Tag]["Type"] : never) : never;
}[TagOf<MembersOf<S>>] &
	string;

type Needed<F extends Fields, P extends string = ""> = {
	[K in keyof F & string]: Optional<F[K]> extends true
		? never
		: Defaulted<F[K]> extends true
			? never
			: Constant<F[K]["Type"]> extends true
				? never
				: [StructOf<F[K]>] extends [never]
					? `${P}${K}`
					: Needed<StructOf<F[K]>, `${P}${K}.`>;
}[keyof F & string];
type Complete<TMissing, TPiece> = [TMissing] extends [never] ? TPiece : { readonly "has no control": TMissing };

interface Own<M, T> {
	readonly error: string | undefined;
	readonly input: (box: View.ElementBuilder<M, never, any, any, "input" | "textarea">) => View.Element<M>;
	readonly pick: (button: View.ElementBuilder<M, never, any, any, any>, value: T) => View.Element<M>;
	readonly value: T | undefined;
}
interface Drawn<M, P extends string, T> {
	<C extends View.Content<M, any>>(draw: (control: Own<M, T>) => C): Piece<M, P, View.Requirements<C>>;
}
type CaseFields<S, V> = CaseOf<MembersOf<S>, TagOf<MembersOf<S>>, V>;
type Views<M, P extends string, S, C> = {
	readonly [V in keyof C]: readonly [label: string, view: (fields: FormOf<M, CaseFields<S, V>, `${P}.`>) => C[V]];
};
type Lacking<P extends string, S, C> = {
	[V in keyof C]: Exclude<Needed<CaseFields<S, V>, `${P}.`>, ShownIn<View.Requirements<C[V]>>>;
}[keyof C];
type Labelled<M, P extends string, S extends Fields[string]> = [CaseNames<S>] extends [never]
	? [ItemOf<S>] extends [never]
		? [Value<S["Type"]>] extends [boolean]
			? (label: string) => Piece<M, P>
			: IsText<Value<S["Type"]>> extends true
				? (label: string, more?: { readonly placeholder?: string }) => Piece<M, P>
				: [Value<S["Type"]>] extends [Key]
					? (label: string, words: { readonly [V in Extract<Value<S["Type"]>, Key>]: string }) => Piece<M, P>
					: unknown
		: (label: string) => Piece<M, P>
	: <C extends { readonly [V in CaseNames<S>]: View.Content<M, any> | null }>(
			label: string,
			cases: Views<M, P, S, C> & Readonly<Record<CaseNames<S>, unknown>>,
		) => Complete<Lacking<P, S, C>, Piece<M, P, Left<C[keyof C]>>>;

type FormOf<M, F extends Fields, P extends string = ""> = {
	readonly [K in keyof F & string as Constant<F[K]["Type"]> extends true ? never : K]: [StructOf<F[K]>] extends [never]
		? Labelled<M, `${P}${K}`, F[K]> & Drawn<M, `${P}${K}`, F[K]["Type"]>
		: FormOf<M, StructOf<F[K]>, `${P}${K}.`>;
};

type Pieces<A> = ReturnType<typeof pieces<A>>;
type First<P> = P extends `${infer Name}.${string}` ? Name : P;
type Missing<F extends Fields, C> = First<Exclude<Needed<F>, ShownIn<View.Requirements<C>>>>;

// What a form neither shows nor makes up is still needed, so whoever places it hands it in.
export type PropsOf<F extends Fields, Needs> = Types.Simplify<
	{ readonly [K in keyof F & Needs]: F[K]["Type"] } & { readonly [K in Exclude<keyof F, Needs>]?: F[K]["Type"] }
>;
interface Saved<out A> {
	readonly _tag: "Saved";
	readonly value: A;
}
type FormNeeds = Exclude<Component.Headless.Requirements<Core["Form"]>, Layer.Success<Core["Save"]["layer"]>>;

export function form<F extends Fields, A, R, const C extends View.Children<never>>(
	command: CommandOf<F, A, R>,
	view: (fields: FormOf<never, F>, ui: Pieces<A>) => C,
): Component.Component<
	string,
	PropsOf<F, Missing<F, C>>,
	null,
	Saved<unknown>,
	Saved<A>,
	R | Left<C> | FormNeeds,
	never,
	Record<never, never>,
	"end"
> {
	const core = formCore(command.name, command.payload as never, command.run as never) as unknown as Core;
	const Form = Html.component({
		events: Events,
		message: Events,
		model: Schema.Null,
		name: `${command.name}Form`,
		props: Props,
		slots: ["end"],
	}).make({
		init: () => null,
		update: ($, saved) => $.emit(saved),
		view: (h) =>
			core.Form(h, {
				onEmit: (saved) => saved,
				props: h.props,
				view: (parts) => {
					const drawn = new Set<string>();
					const content = view(controls(h as never, parts, parts.plan, drawn) as never, pieces<A>(h as never, parts));
					return parts.root(h.form.class("space-y-3")).children(content as never, alert(h, leftover(parts, drawn)), h.slots.end);
				},
			}),
	});
	return Component.provide(Form as never, core.Save.layer as unknown as Layer.Layer<never>) as never;
}
