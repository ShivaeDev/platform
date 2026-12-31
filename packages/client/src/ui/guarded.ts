import { Schema } from "effect";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Command, Component, UiSchema, type View } from "effect/ui";
import { Html } from "effect/ui/html";
import { type FailureView, failureView } from "#ui/failureView.ts";
import { ReadAgain } from "#ui/ReadAgain.ts";

const Message = UiSchema.TaggedEnum({ Asked: {}, Crashed: {}, Moved: {}, Retried: {} });
type Message = typeof Message.Type;

interface Guard {
	readonly fallback: () => View.Content<Message>;
	readonly key: string;
	readonly onFailure: () => Message;
}

function crashed() {
	return Message.Crashed();
}

const Asked = UiSchema.TaggedEnum({ Retry: {} });

function crashScreen(failure: FailureView) {
	return Html.component({
		events: Asked,
		message: Asked,
		model: Schema.Null,
		name: "CrashScreen",
		props: Schema.Struct({ retrying: Schema.Boolean }),
	}).make({
		init: () => null,
		update: { Retry: ($) => $.emit(Asked.Retry()) },
		view: (h) => failure(h, { retry: Asked.Retry(), retrying: h.props.retrying }),
	});
}

// Keeps a crash of the part it draws from taking the rest of the app along. Retry or another page draws the part again.
export function guarded<TProps extends { readonly page: string }>(
	name: string,
	props: Schema.Codec<TProps, unknown>,
	failure: FailureView,
	draw: (h: Html.H<Message>, props: TProps, guard: Guard) => View.Content<Message, AtomRegistry.AtomRegistry>,
) {
	const CrashScreen = crashScreen(failure);
	return Html.component({
		message: Message,
		model: Schema.Struct({ attempt: Schema.Int, crashed: Schema.Boolean, retrying: Schema.Boolean }),
		name,
		props,
	})
		.make({
			init: () => ({ attempt: 0, crashed: false, retrying: false }),
			onPropsChange: (now, before) => (now.page === before.page ? undefined : Message.Moved()),
			update: {
				Asked: ($) => ($.model.retrying ? $.model : $.evolve({ retrying: true }).run(ReadAgain.make().pipe(Command.map(() => Message.Retried())))),
				Crashed: ($) => $.evolve({ crashed: true }),
				Moved: ($) => ($.model.crashed ? $.set({ attempt: $.model.attempt + 1, crashed: false, retrying: false }) : $.model),
				Retried: ($) => ($.model.retrying ? $.set({ attempt: $.model.attempt + 1, crashed: false, retrying: false }) : $.model),
			},
			view: (h, { attempt, retrying }) => {
				const key = String(attempt);
				// The app's own words for a crash can crash as well, and then platform's stand there.
				const words = {
					fallback: () => failureView(h, { retry: Message.Asked(), retrying }),
					key,
					onEmit: { Retry: () => Message.Asked() },
					onFailure: crashed,
					props: { retrying },
				};
				return draw(h, h.props, { fallback: () => CrashScreen(h, words), key, onFailure: crashed });
			},
		})
		.pipe(Component.provide(ReadAgain.layer));
}
