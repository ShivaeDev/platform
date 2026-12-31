import { Schema } from "effect";
import type { AtomRegistry } from "effect/reactivity/AtomRegistry";
import { UiSchema, type View } from "effect/ui";
import { Html } from "effect/ui/html";
import type { ForSignedIn } from "@shivaedev/client/ui/needs.ts";
import type { Send } from "@shivaedev/client/ui/Send.ts";
import { SettingsRow, type SettingsRowOptions } from "@shivaedev/kit/SettingsRow.ts";
import { Sheet } from "@shivaedev/kit/Sheet.ts";
import { pageAddress } from "#pageAddress.ts";

const Message = UiSchema.TaggedEnum({ Asked: {}, Closed: {}, Done: { words: Schema.NullOr(Schema.String) } });
type Message = typeof Message.Type;

export type Content<M> = View.Content<M, AtomRegistry | ForSignedIn | Send>;

export interface Finish {
	readonly close: Message;
	readonly done: (words?: string) => Message;
}

interface Setting<TProps> {
	readonly content: (h: Html.H<Message>, props: TProps, finish: Finish) => View.Children<Message, AtomRegistry | ForSignedIn | Send>;
	readonly description?: (props: TProps) => string;
	readonly hash?: (props: TProps) => string;
	readonly name: string;
	readonly row: (props: TProps) => SettingsRowOptions;
	readonly title: (props: TProps) => string;
}

// A page whose address ends with it opens the dialog, for somebody who signs in again and comes back to it. A link from outside, such as
// `#delete-account`, does not know whom it leads here.
function opensAt(own: string | undefined) {
	const asked = pageAddress().hash;
	return asked !== "" && (own === asked || own?.startsWith(`${asked}.`) === true);
}

export type Row<TProps> = <M>(h: Html.H<M>, placed: { readonly key?: string; readonly props: TProps }) => Content<M>;

export function settingRow<TProps extends object>(setting: Setting<TProps>): Row<TProps>;
export function settingRow({ content, description, hash, name, row, title }: Setting<object>): Row<object> {
	const Component = Html.component({
		message: Message,
		model: Schema.Struct({ open: Schema.Boolean, said: Schema.NullOr(Schema.String) }),
		name,
		props: Schema.Struct({ given: Schema.Any }),
	}).make({
		init: ({ props }) => ({ open: opensAt(hash?.(props.given)), said: null }),
		update: {
			Asked: ($) => $.set({ open: true, said: null }),
			Closed: ($) => $.evolve({ open: false }),
			Done: ($, { words }) => $.set({ open: words !== null, said: words }),
		},
		view: (h, { open, said }) => {
			const { given } = h.props;
			return h.div(
				SettingsRow(h, row(given)).attr("aria-haspopup", "dialog").on("click", Message.Asked()),
				Sheet(h, {
					children: () =>
						said === null ? content(h, given, { close: Message.Closed(), done: (words) => Message.Done({ words: words ?? null }) }) : [],
					// The sheet takes the focus when its form is gone, and a screen reader then reads its description.
					description: said ?? description?.(given),
					onClose: Message.Closed(),
					open,
					title: title(given),
				}),
			);
		},
	});
	return (h, { key, props }) => Component(h, { key, props: { given: props } });
}
