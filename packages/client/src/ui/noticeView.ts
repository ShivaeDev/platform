import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

export type NoticeKind = "failure" | "success";

// Each part takes the element that the app draws for it and brings the words, the press and what a screen reader needs.
type Part<Tag extends string> = <B extends View.PartTarget<Tag>>(element: B) => ReturnType<B["attr"]>;

export interface NoticeParts {
	readonly action: Part<"button">;
	readonly answer: Part<string>;
	readonly dismiss: Part<"button">;
	readonly message: Part<string>;
	readonly root: <B extends View.PartTarget<"div"> & { readonly key: (key: string) => View.PartTarget<"div"> }>(element: B) => ReturnType<B["attr"]>;
}

export interface ShownNotice<Msg> {
	readonly about?: "newVersion" | undefined;
	readonly action?: { readonly label: string; readonly pending: boolean; readonly press: Msg } | undefined;
	// What came of the action, once it is known.
	readonly answer?: string | undefined;
	readonly kind: NoticeKind;
	readonly message: string;
	readonly parts: NoticeParts;
}

export type NoticeView = <Msg>(h: Html.H<Msg>, notice: ShownNotice<Msg>) => View.Content<Msg>;

export const noticeView: NoticeView = (h, { action, answer, message, parts }) =>
	parts
		.root(h.div)
		.children(
			parts.message(h.p).children(message),
			answer !== undefined && parts.answer(h.p).children(answer),
			action !== undefined && parts.action(h.button).disabled(action.pending).on("click", action.press).children(action.label),
			parts.dismiss(h.button).children("Dismiss"),
		);
