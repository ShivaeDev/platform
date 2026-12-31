import { type Effect, Schema } from "effect";
import { Component, type View } from "effect/ui";
import { Html } from "effect/ui/html";
import { pieces } from "#effectui/helpers/ui.ts";
import { saveForm } from "#effectui/saveForm.ts";

type Pieces = ReturnType<typeof pieces<never>>;
type PartsOf<F> = F extends Component.Headless<infer _P, infer _E, infer Parts, infer _R, infer _V> ? Parts : never;

export function createForm<const N extends string, TInput, A, E, R, C extends View.Content<never, unknown>>(
	name: string,
	command: { readonly run: (input: TInput) => Effect.Effect<A, E, R> },
	options: {
		readonly fields: Readonly<Record<N, Schema.Codec<unknown, string>>>;
		readonly input: (values: Readonly<Record<N, string>>) => TInput;
		readonly view: (ui: Pieces, form: PartsOf<ReturnType<typeof saveForm<N, TInput, A, E, R, null>>["Form"]>) => C;
	},
) {
	const create = saveForm<N, TInput, A, E, R, null>(name, command, { ...options, startsOver: true });
	const empty = Object.fromEntries(Object.keys(options.fields).map((field) => [field, ""]));
	return Html.component({ message: Schema.Never, model: Schema.Null, name: `${name}Screen` })
		.make({
			init: () => null,
			update: ($) => $.model,
			view: (h) =>
				create.Form(h, {
					onEmit: { Saved: () => undefined },
					props: { fixed: null, values: empty },
					view: (form) => options.view(pieces(h), form as never),
				}),
		})
		.pipe(Component.provide(create.layer));
}
