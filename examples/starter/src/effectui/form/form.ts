import { type DateTime, type Effect, type Layer, type Redacted, Schema, type Types } from "effect";
import { Component, UiSchema, type View } from "effect/ui";
import { Html } from "effect/ui/html";
import { Events, formCore, GIVEN, type Live, OWN_KEY, Record as Props } from "#effectui/form/formCore.ts";
import { controls, fromBefore, leftover, pieces, spoken } from "#effectui/form/pieces.ts";

type Fields = Schema.Struct.Fields;
interface CommandOf<F extends Fields, A, R> {
	readonly name: string;
	readonly payload: Schema.Struct<F>;
	readonly run: (input: Schema.Struct.Type<F>) => Effect.Effect<A, unknown, R>;
	readonly subject?: string | undefined;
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
type IsText<T> = [T] extends [string] | [number] ? (Fixed<T> extends true ? false : true) : [T] extends [Redacted.Redacted<string>] ? true : false;

type Bare<S> = S extends { readonly schema: infer Inner } ? Bare<Inner> : S;
type Optional<S> = S extends Fields[string] ? (Record<never, never> extends Schema.Struct.Type<{ readonly field: S }> ? true : false) : false;
type Defaulted<S extends Fields[string]> =
	Optional<S> extends true ? false : Record<never, never> extends Schema.Struct.MakeIn<{ readonly field: S }> ? true : false;
type Choice<T> = [T] extends [boolean] ? true : [T] extends [Key] ? Fixed<T> : false;
type StructOf<S> = Optional<S> extends true ? never : Bare<S> extends Schema.Struct<infer F extends Fields> ? F : never;
type MembersOf<S> =
	Optional<S> extends true
		? never
		: Bare<S> extends { readonly members: readonly (infer Member)[] }
			? Member extends Schema.Null
				? never
				: [MembersOf<Member>] extends [never]
					? Member
					: MembersOf<Member>
			: Bare<S> extends { readonly cases: infer C }
				? C[keyof C]
				: never;
type TagOf<Member> = "_tag" extends Tags<Member> ? "_tag" : "kind" extends Tags<Member> ? "kind" : Tags<Member>;
type Tags<Member> = { [K in keyof AnyFields<Member>]: SomeOpen<Member, K> extends false ? K : never }[keyof AnyFields<Member>] & string;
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
		: Constant<F[K]["Type"]> extends true
			? never
			: [Defaulted<F[K]>, [F[K]["Type"]] extends [number] ? true : Choice<F[K]["Type"]>] extends [true, false]
				? never
				: [StructOf<F[K]>] extends [never]
					? `${P}${K}`
					: Needed<StructOf<F[K]>, `${P}${K}.`>;
}[keyof F & string];
type Complete<TMissing, TPiece> = [TMissing] extends [never] ? TPiece : { readonly "has no control": TMissing };

type Bound = "a control";
interface Own<M, T> {
	readonly input: (box: View.ElementBuilder<M, never, any, any, "input" | "textarea">) => View.Element<M, Shows<Bound>>;
	readonly pick: (
		option: View.ContainerBuilder<M, never, any, any, "label">,
		value: Value<T>,
		name: string,
	) => View.ContainerBuilder<M, Shows<Bound>, Record<never, never>, any, "label">;
	readonly value: T | undefined;
}
interface Look {
	readonly label?: "hidden";
}
interface Drawn<M, P extends string, T> {
	<C extends View.Content<M, any>>(
		label: string,
		draw: (control: Own<M, T>) => C,
		look?: Look,
	): Bound extends ShownIn<View.Requirements<C>> | (0 extends 1 & View.Requirements<C> ? Bound : never)
		? Piece<M, P, View.Requirements<C>>
		: { readonly "draws nothing a person can use": P };
}
type CaseFields<S, V> = CaseOf<MembersOf<S>, TagOf<MembersOf<S>>, V>;
type Views<M, P extends string, S, C> = {
	readonly [V in keyof C]: V extends "null" ? string : readonly [label: string, view: (fields: FormOf<M, CaseFields<S, V>, `${P}.`>) => C[V]];
};
type Lacking<P extends string, S, C> = {
	[V in Exclude<keyof C, "null">]: 0 extends 1 & View.Requirements<C[V]> ? never : Exclude<Needed<CaseFields<S, V>, `${P}.`>, Always<C[V]>>;
}[Exclude<keyof C, "null">];
type Open<S extends Fields[string]> = null extends S["Type"] ? "null" : Optional<S> extends true ? "null" : never;
export interface Sets<T, All> {
	readonly sets?: (value: T) => Partial<All>;
}
interface Typing extends Look {
	readonly autocomplete?: "email" | "name" | "one-time-code" | "username";
	readonly placeholder?: string;
}
interface Secret extends Look {
	readonly autocomplete: "current-password" | "new-password" | "off";
}
type Choices<T> = readonly (readonly [value: T, word: string])[];
type ElementOf<S> = Optional<S> extends true ? never : Bare<S> extends Schema.$Array<infer Item> ? Item["Type"] : never;
type Labelled<M, P extends string, S extends Fields[string], All> = [CaseNames<S>] extends [never]
	? [ElementOf<S>] extends [never]
		? [Value<S["Type"]>] extends [boolean]
			? (label: string, more?: Sets<boolean, All>) => Piece<M, P>
			: [Value<S["Type"]>] extends [Date] | [DateTime.Utc]
				? {
						(label: string, more: { readonly zone: string }): Piece<M, P>;
						(label: string, choices: Choices<S["Type"]>): Piece<M, P>;
					}
				: [Value<S["Type"]>] extends [Redacted.Redacted<string>]
					? (label: string, more: Secret) => Piece<M, P>
					: IsText<Value<S["Type"]>> extends true
						? {
								(label: string, more?: Typing & Sets<S["Type"], All>): Piece<M, P>;
								(label: string, choices: Choices<S["Type"]>, more?: Sets<S["Type"], All>): Piece<M, P>;
							}
						: [Value<S["Type"]>] extends [Key]
							? (
									label: string,
									words: { readonly [V in Extract<Value<S["Type"]>, Key> | Open<S>]: string },
									more?: Sets<S["Type"], All>,
								) => Piece<M, P>
							: unknown
		: [ElementOf<S>] extends [Key]
			? Fixed<ElementOf<S>> extends true
				? (label: string, words: { readonly [V in ElementOf<S> & Key]: string }) => Piece<M, P>
				: { (label: string): Piece<M, P>; (label: string, choices: Choices<ElementOf<S>>): Piece<M, P> }
			: [ElementOf<S>] extends [Date] | [DateTime.Utc]
				? (label: string, choices: Choices<ElementOf<S>>) => Piece<M, P>
				: unknown
	: <const C extends { readonly [V in CaseNames<S>]: View.Content<M, any> | View.Children<M> | null }>(
			label: string,
			cases: Views<M, P, S, C> & Readonly<Record<CaseNames<S>, unknown>> & (null extends S["Type"] ? { readonly null: string } : unknown),
		) => Complete<Lacking<P, S, C>, Piece<M, P, Left<C[Exclude<keyof C, "null">]>>>;
interface Read<out T> {
	readonly value: T | undefined;
}

type FormOf<M, F extends Fields, P extends string = "", All = Schema.Struct.Type<F>> = {
	readonly [K in keyof F & string as Constant<F[K]["Type"]> extends true ? never : K]: [StructOf<F[K]>] extends [never]
		? Labelled<M, `${P}${K}`, F[K], All> & { readonly draw: Drawn<M, `${P}${K}`, F[K]["Type"]> } & Read<F[K]["Type"]>
		: FormOf<M, StructOf<F[K]>, `${P}${K}.`, All>;
};

type Pieces<A, All> = ReturnType<typeof pieces<A, Partial<All>>>;
export type FieldsOf<S extends Schema.Struct<Fields>> = FormOf<never, S["fields"]>;
export type Ui<S extends Schema.Top> = Pieces<unknown, S["Type"]>;
type First<P> = P extends `${infer Name}.${string}` ? Name : P;
export type Always<C> = C extends readonly unknown[]
	? number extends C["length"]
		? C extends readonly [unknown, ...unknown[]] | readonly [...unknown[], unknown]
			? InTuple<C>
			: [Extract<C[number], Nothing>] extends [never]
				? ShownIn<View.Requirements<C[number]>>
				: never
		: InTuple<C>
	: Sure<C>;
type InTuple<C> = C extends readonly [infer First, ...infer Rest]
	? Sure<First> | InTuple<Rest>
	: C extends readonly [...infer Rest, infer Last]
		? InTuple<Rest> | Sure<Last>
		: never;
type Nothing = false | null | undefined | "" | 0;
type Sure<E> = (E extends unknown ? (path: ShownIn<View.Requirements<E>>) => void : never) extends (path: infer P) => void ? P : never;
type Missing<F extends Fields, C> = First<Exclude<Needed<F>, Always<C>>>;

export type PropsOf<F extends Fields, Needs> = Types.Simplify<
	{ readonly [K in keyof F & Needs]: F[K]["Type"] } & { readonly [K in Exclude<keyof F, Needs>]?: F[K]["Type"] }
>;
type Apart<F, X> = [keyof F & keyof X] extends [never] ? unknown : { readonly "page data takes the name of a field": keyof F & keyof X };
interface Saved<out A> {
	readonly _tag: "Saved";
	readonly value: A;
}
type FormNeeds = Exclude<Component.Headless.Requirements<Core["Form"]>, Layer.Success<Core["Save"]["layer"]>>;

const MOST_FILLS_AT_ONCE = 9;

// Effect UI tells a component its key only inside its id, which writes the path's brackets as `_2j_` and `_2l_`.
function ownKey(id: string): string {
	return id.slice(id.lastIndexOf("_2j_") + 4, id.lastIndexOf("_2l_"));
}

export function viewOf<S extends Schema.Struct<Fields>, const C extends View.Children<never>, X extends object = Record<never, never>>(
	_schema: S,
	view: (fields: FieldsOf<S>, ui: Ui<S>, given: X) => C,
) {
	return view;
}

export function form<F extends Fields, A, R, const C extends View.Children<never>, X extends object = Record<never, never>>(
	command: CommandOf<F, A, R> & Apart<F, X>,
	view: (fields: FormOf<never, F>, ui: Pieces<A, Schema.Struct.Type<F>>, given: X) => C,
): Component.Component<
	string,
	Types.Simplify<PropsOf<F, Missing<F, C>> & X>,
	null,
	Saved<unknown>,
	Saved<A>,
	R | Left<C> | FormNeeds,
	never,
	Record<never, never>,
	"end"
> {
	const shown = new Set<string>();
	const core = formCore(command as never, shown) as unknown as Core;
	const Message = UiSchema.TaggedEnum({ Filled: { values: Props }, Saved: { value: Schema.Unknown } });
	const Form = Html.component({
		events: Events,
		message: Message,
		model: Schema.Struct({ fills: Schema.Array(Props), turn: Schema.Number }),
		name: `${command.name}Form`,
		props: Props,
		restore: false,
		slots: ["end"],
	}).make({
		init: () => ({ fills: [], turn: 0 }),
		update: {
			Filled: ($, { values }) => $.evolve({ fills: (fills) => [...fills, values].slice(-MOST_FILLS_AT_ONCE), turn: (turn) => turn + 1 }),
			Saved: ($, { value }) => $.emit(Events.Saved({ value })),
		},
		view: (h, filled) => {
			const live: Live = { alone: false, names: new Map(), offers: new Map(), said: new Set() };
			const own = { ...h.props, [OWN_KEY]: ownKey(h.id("")) };
			return core.Form(h, {
				key: core.keyOf(own),
				onEmit: { Saved: ({ value }) => Message.Saved({ value }) },
				props: { ...own, [GIVEN]: { ...filled, live } },
				view: (parts) => {
					live.names.clear();
					live.offers.clear();
					live.said.clear();
					const ui = pieces<A, never>(h as never, parts, live, (values) => Message.Filled({ values }) as never);
					const content = view(controls(h as never, parts, live, parts.plan) as never, ui as never, h.props as never);
					for (const path of live.names.keys()) {
						shown.add(path);
					}
					return h.div
						.class("space-y-3")
						.children(
							parts
								.root(h.form.class("space-y-4"), live)
								.children(fromBefore(h as never, parts), content as never, leftover(h as never, parts, live)),
							spoken(h as never, parts, live),
							h.slots.end,
						);
				},
			});
		},
	});
	return Component.provide(Form as never, core.Save.layer as unknown as Layer.Layer<never>) as never;
}
