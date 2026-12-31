import { Schema } from "effect";
import type { AtomRegistry } from "effect/reactivity/AtomRegistry";
import { type Router, UiSchema, type View } from "effect/ui";
import { Html } from "effect/ui/html";
import type { GoTo } from "@shivaedev/client/ui/GoTo.ts";
import type { ForSignedIn } from "@shivaedev/client/ui/needs.ts";
import type { SendCommand } from "@shivaedev/client/ui/SendCommand.ts";
import { Dialog } from "@shivaedev/kit/Dialog.ts";
import { ListRow } from "@shivaedev/kit/ListRow.ts";
import type { NeedsAccount } from "#account.ts";
import { pageAddress } from "#pageAddress.ts";

const Message = UiSchema.TaggedEnum({ Asked: {}, Closed: {}, Done: { words: Schema.NullOr(Schema.String) } });
type Message = typeof Message.Type;

export type Content<M> = View.Content<M, AtomRegistry | ForSignedIn | GoTo | NeedsAccount | Router.Services | SendCommand>;

export interface Finish {
	readonly close: Message;
	readonly done: (words?: string) => Message;
}

interface RowLook {
	readonly hint?: string | null | undefined;
	readonly label: string;
	readonly value?: string | undefined;
	readonly variant?: "destructive" | undefined;
}

interface Setting<TProps> {
	readonly content: (
		h: Html.H<Message>,
		props: TProps,
		finish: Finish,
	) => View.Children<Message, AtomRegistry | ForSignedIn | GoTo | NeedsAccount | Router.Services | SendCommand>;
	readonly description?: (props: TProps) => string;
	readonly hash?: (props: TProps) => string;
	readonly name: string;
	readonly row: (props: TProps) => RowLook;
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
			const { label, ...look } = row(given);
			const finish = { close: Message.Closed(), done: (words?: string) => Message.Done({ words: words ?? null }) };
			return h.div.style({ display: "contents" }).children(
				ListRow(h, label, look).attr("aria-haspopup", "dialog").on("click", Message.Asked()),
				// The dialog takes the focus when its form is gone, and a screen reader then reads its description.
				open
					&& Dialog(h, title(given), { description: said ?? description?.(given), onClose: Message.Closed() }, () =>
						said === null ? content(h, given, finish) : [],
					),
			);
		},
	});
	return (h, { key, props }) => Component(h, { key, props: { given: props } });
}
