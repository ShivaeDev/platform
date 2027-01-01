import { Schema } from "effect";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Command, Component, UiSchema, type View } from "effect/ui";
import { Html } from "effect/ui/html";
import { UNEXPECTED_WORDING } from "@shivaedev/errors/BoundaryWording.ts";
import { crashScreen } from "#ui/crashScreen.ts";
import { failureView } from "#ui/failureView.ts";
import type { LookOfReads } from "#ui/look.ts";
import { NOT_OPENED } from "#ui/notOpened.ts";
import type { Around } from "#ui/pages.ts";
import { ReadAgain } from "#ui/ReadAgain.ts";

const Message = UiSchema.TaggedEnum({ Asked: {}, Crashed: {}, Moved: {}, Retried: {} });
type Message = typeof Message.Type;

interface Guard {
	readonly fallback: () => View.Content<Message, AtomRegistry.AtomRegistry>;
	readonly key: string;
	readonly onFailure: () => Message;
}

function crashed() {
	return Message.Crashed();
}

// Keeps a crash of the part it draws from taking the rest of the app along. Try again or another page draws the part again.
export function guarded<TProps extends { readonly page: string }>(
	name: string,
	props: Schema.Codec<TProps, unknown>,
	look: LookOfReads,
	draw: (h: Html.H<Message>, props: TProps, guard: Guard) => View.Content<Message, Around>,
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
					fallback: () =>
						failureView(h, {
							heading: NOT_OPENED,
							message: UNEXPECTED_WORDING,
							retry: Message.Asked(),
							retrying,
							retryLabel: "Try again",
							whole: true,
						}),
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
