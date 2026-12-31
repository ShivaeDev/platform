import { Effect, Schema } from "effect";
import type { View } from "effect/ui";
import { Html } from "effect/ui/html";
import { HtmlLocator, HtmlPlay } from "effect/ui/html/testing";
import { ToastProvider } from "effect/ui/kit";

export const label = HtmlLocator.label;
export const button = (name: string) => HtmlLocator.role("button", { name });

export const checkbox = (name: string) => HtmlLocator.role("checkbox", { name });
export const radio = (name: string) => HtmlLocator.role("radio", { name });

export function saving<P extends Schema.Top, A>(payload: P, answer: (input: P["Type"]) => A) {
	const saved: P["Type"][] = [];
	const command = {
		name: "saving",
		payload,
		run: (input: P["Type"]) =>
			Effect.sync(() => {
				saved.push(input);
				return answer(input);
			}),
	};
	return { command, saved };
}

export function opened<R>(content: (h: Html.H<never>) => View.Child<never, R>) {
	const Page = Html.component({ message: Schema.Never, model: Schema.Null, name: "Page" }).make({
		init: () => null,
		update: ($) => $.model,
		view: (h) => ToastProvider(h, { view: (toasts) => h.div(content(h), toasts.viewport(h.div)) }),
	});
	return HtmlPlay.make(Page, {});
}
