import { Cause, Schema } from "effect";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Command, Component, type Router, UiSchema, type View } from "effect/ui";
import { Html } from "effect/ui/html";
import { UNEXPECTED_WORDING } from "@shivaedev/errors/BoundaryWording.ts";
import { failureView } from "#ui/failureView.ts";
import type { LookOfReads } from "#ui/look.ts";
import { ReadAgain } from "#ui/ReadAgain.ts";
import { unexpectedFailure } from "#unexpectedFailure.ts";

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

function crashScreen({ failure, words }: LookOfReads) {
	return Html.component({
		events: Asked,
		message: Asked,
		model: Schema.Null,
		name: "CrashScreen",
		props: Schema.Struct({ retrying: Schema.Boolean }),
	}).make({
		init: () => null,
		update: { Retry: ($) => $.emit(Asked.Retry()) },
		view: (h) => failure(h, { message: words(unexpectedFailure(Cause.empty)), retry: Asked.Retry(), retrying: h.props.retrying, whole: true }),
	});
}

// Keeps a crash of the part it draws from taking the rest of the app along. Retry or another page draws the part again.
export function guarded<TProps extends { readonly page: string }>(
	name: string,
	props: Schema.Codec<TProps, unknown>,
	look: LookOfReads,
	draw: (h: Html.H<Message>, props: TProps, guard: Guard) => View.Content<Message, AtomRegistry.AtomRegistry | Router.Router>,
) {
	const CrashScreen = crashScreen(look);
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
					fallback: () => failureView(h, { message: UNEXPECTED_WORDING, retry: Message.Asked(), retrying, whole: true }),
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
