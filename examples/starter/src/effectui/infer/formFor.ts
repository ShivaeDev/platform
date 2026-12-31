import { type Effect, type Layer, Schema } from "effect";
import { Component, type View } from "effect/ui";
import { Html } from "effect/ui/html";
import { pieces } from "#effectui/helpers/ui.ts";
import { formCore, type Values } from "#effectui/infer/formCore.ts";
import { INPUT } from "#effectui/ui.ts";

type Fields = Schema.Struct.Fields;
interface CommandOf<F extends Fields, A, R> {
	readonly name: string;
	readonly payload: Schema.Struct<F>;
	readonly run: (input: Schema.Struct.Type<F>) => Effect.Effect<A, unknown, R>;
}

// A piece leaves the name of its field in the view's type, the way a component leaves the services it needs.
export interface Shows<out K extends string> {
	readonly "~shows": K;
}
type ShownIn<R> = R extends Shows<infer K> ? K : never;

type Value<T> = NonNullable<T>;
type Kind<T> = [Value<T>] extends [boolean]
	? "flag"
	: [Value<T>] extends [number]
		? "text"
		: [Value<T>] extends [string]
			? Record<never, never> extends Record<Value<T>, 1>
				? "text"
				: "choice"
			: never;
type PartsOf<T> = T extends Component.Headless<infer _P, infer _E, infer Parts, infer _R, infer _V> ? Parts : never;
interface TextOptions {
	readonly placeholder?: string;
}
type Piece<M, K extends string> = View.Element<M, Shows<K>>;
type Control<M, K extends string, T> = {
	choice: (label: string, words: Readonly<Record<Extract<Value<T>, string>, string>>) => Piece<M, K>;
	flag: (label: string) => Piece<M, K>;
	text: (label: string, options?: TextOptions) => Piece<M, K>;
}[Kind<T>];

type FormOf<M, F extends Fields, A> = {
	readonly [K in keyof F & string as [Kind<F[K]["Type"]>] extends [never] ? never : K]: Control<M, K, F[K]["Type"]>;
} & {
	readonly $: {
		readonly dirty: boolean;
		readonly error: string | undefined;
		readonly root: View.Part<"form", [], never>;
		readonly saved: A | null;
		readonly saving: boolean;
	};
};

// A payload field that no piece shows and nothing fills in would refuse every save without a word on screen.
type Covered<Missing> = [Missing] extends [never] ? unknown : { readonly "this field is neither shown nor given": Missing };
type Left<C> = Exclude<View.Requirements<C>, Shows<string>>;

function controls(h: Html.H<never>, form: PartsOf<Core["Form"]>) {
	const error = (field: string) => {
		const words = form.error(field);
		return words !== undefined && h.p.attr("role", "alert").class("text-destructive text-sm").children(words);
	};
	const draw = {
		choice: (field: string, label: string, words: Readonly<Record<string, string>>) =>
			h.div
				.attrs({ "aria-label": label, role: "group" })
				.class("space-y-2")
				.children(
					h.p.class("text-sm font-medium").children(label),
					h.div
						.class("flex gap-2")
						.children(
							Object.entries(words).map(([value, word]) =>
								form
									.choice(
										h.button.key(value).class("aria-pressed:bg-primary aria-pressed:text-primary-foreground rounded-md border px-3 py-2 text-sm"),
										field,
										value,
									)
									.children(word),
							),
						),
					error(field),
				),
		flag: (field: string, label: string) =>
			form.label(h.label.class("flex items-center gap-2 text-sm font-medium"), field).children(form.flag(h.input, field), label),
		text: (field: string, label: string, options: TextOptions = {}) =>
			h.div
				.class("w-full space-y-2")
				.children(
					form.label(h.label.class("block text-sm font-medium"), field).children(label),
					form.input(h.input.attrs({ ...options }).class(INPUT), field),
					error(field),
				),
	};
	return Object.fromEntries(
		[...form.kinds].map(([field, kind]) => {
			const make = draw[kind === "number" ? "text" : kind] as (field: string, ...rest: readonly unknown[]) => unknown;
			return [field, (...rest: readonly unknown[]) => make(field, ...rest)];
		}),
	);
}

type Pieces<M> = ReturnType<typeof pieces<M>>;
type Core = ReturnType<typeof formCore<never>>;
interface Save {
	readonly Save: unique symbol;
}

function made<F extends Fields, A, R>(command: CommandOf<F, A, R>, options: { readonly given?: () => Values; readonly startsOver: boolean }) {
	const core = formCore(command.name, command.payload as never, command.run as never, options) as unknown as Core;
	const layer = core.Save.layer as unknown as Layer.Layer<Save, never, R>;
	function show<M>(
		h: Html.H<M>,
		row: Values,
		view: (ui: Pieces<M>, form: FormOf<M, F, A>) => unknown,
		onSaved?: (value: A) => M | undefined,
	): View.Child<M, never> {
		return core.Form(h as never, {
			onEmit: { Saved: ({ value }: { readonly value: unknown }) => onSaved?.(value as A) } as never,
			props: { row },
			view: (form) => {
				const $ = { dirty: form.dirty, error: form.error(""), root: form.root, saved: form.saved, saving: form.saving };
				return view(pieces(h), { ...controls(h as never, form as never), $ } as never) as never;
			},
		}) as never;
	}
	return { layer, show };
}

type Input<F extends Fields> = Schema.Struct.Type<F>;

export function createForm<F extends Fields, A, R, C, G extends Partial<Input<F>> = Record<never, never>>(
	command: CommandOf<F, A, R>,
	options: {
		readonly given?: () => G;
		readonly start?: Partial<Input<F>>;
		readonly view: (ui: Pieces<never>, form: FormOf<never, F, A>) => C & Covered<Exclude<keyof F, keyof G | ShownIn<View.Requirements<C>>>>;
	},
) {
	const { layer, show } = made(command, { ...(options.given && { given: options.given as () => Values }), startsOver: true });
	const start = { ...options.start } as Values;
	const Screen = Html.component({ message: Schema.Never, model: Schema.Null, name: `${command.name}Screen` }).make({
		init: () => null,
		update: ($) => $.model,
		view: (h) => show(h, start, options.view as never) as View.Child<never, Save>,
	});
	return Screen.pipe(Component.provide(layer)) as unknown as Needs<typeof Screen, R | Left<C>>;
}

type Needs<TComponent, R> =
	TComponent extends Component.Component<infer N, infer P, infer Model, infer Msg, infer E, infer _R, infer V, infer L, infer S>
		? Component.Component<N, P, Model, Msg, E, R, V, L, S>
		: never;

export function editForm<F extends Fields, A, R>(command: CommandOf<F, A, R>) {
	const { layer, show } = made(command, { startsOver: false });
	return {
		layer,
		show: <M, TRow extends object, C>(
			h: Html.H<M>,
			options: {
				readonly onSaved?: (value: A) => M | undefined;
				readonly row: TRow & { readonly [K in keyof TRow & keyof F]: F[K]["Type"] };
				readonly view: (ui: Pieces<M>, form: FormOf<M, F, A>) => C & Covered<Exclude<keyof F, keyof TRow | ShownIn<View.Requirements<C>>>>;
			},
		): View.Child<M, Save | Left<C>> => show(h, options.row as Values, options.view, options.onSaved) as never,
	};
}
