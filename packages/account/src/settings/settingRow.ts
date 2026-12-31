import { Schema } from "effect";
import type { AtomRegistry } from "effect/reactivity/AtomRegistry";
import { UiSchema, type View } from "effect/ui";
import { Html } from "effect/ui/html";
import type { Send } from "@shivaedev/client/ui/Send.ts";
import { Dialog } from "@shivaedev/kit/Dialog.ts";
import { SettingsRow, type SettingsRowOptions } from "@shivaedev/kit/SettingsRow.ts";
import { pageAddress } from "#adapters/pageAddress.ts";

const Message = UiSchema.TaggedEnum({ Asked: {}, Closed: {}, Done: { words: Schema.NullOr(Schema.String) } });
type Message = typeof Message.Type;

export type Content<M> = View.Content<M, AtomRegistry | Send>;

export interface Finish {
	readonly close: Message;
	readonly done: (words?: string) => Message;
}

interface Setting<TProps> {
	readonly content: (h: Html.H<Message>, props: TProps, finish: Finish) => View.Children<Message, AtomRegistry | Send>;
	readonly description?: (props: TProps) => string;
	// A page whose address ends with it opens the dialog, for somebody who signs in again and comes back to it.
	readonly hash?: (props: TProps) => string;
	readonly name: string;
	readonly row: (props: TProps) => SettingsRowOptions;
	readonly title: (props: TProps) => string;
}

export type Row<TProps> = <M>(h: Html.H<M>, placed: { readonly key?: string; readonly props: TProps }) => Content<M>;

// One line of the page, and the dialog that it opens. `done` with words keeps it open to say what happens next.
export function settingRow<TProps extends object>(setting: Setting<TProps>): Row<TProps>;
export function settingRow({ content, description, hash, name, row, title }: Setting<object>): Row<object> {
	const Component = Html.component({
		message: Message,
		model: Schema.Struct({ open: Schema.Boolean, said: Schema.NullOr(Schema.String) }),
		name,
		props: Schema.Struct({ given: Schema.Any }),
	}).make({
		init: ({ props }) => ({ open: hash?.(props.given) === pageAddress().hash, said: null }),
		update: {
			Asked: ($) => $.set({ open: true, said: null }),
			Closed: ($) => $.evolve({ open: false }),
			Done: ($, { words }) => $.set({ open: words !== null, said: words }),
		},
		view: (h, { open, said }) => {
			const { given } = h.props;
			return h.div(
				SettingsRow(h, row(given)).attr("aria-haspopup", "dialog").on("click", Message.Asked()),
				Dialog(h, {
					children: () =>
						said === null
							? content(h, given, { close: Message.Closed(), done: (words) => Message.Done({ words: words ?? null }) })
							: [h.p.attr("role", "status").children(said)],
					description: said === null ? description?.(given) : undefined,
					onClose: Message.Closed(),
					open,
					title: title(given),
				}),
			);
		},
	});
	return (h, { key, props }) => Component(h, { key, props: { given: props } });
}
