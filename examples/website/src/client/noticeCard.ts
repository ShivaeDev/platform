import type { NoticeView } from "@shivaedev/client/ui/noticeView.ts";
import { Button } from "@shivaedev/kit/Button.ts";

// How a notice looks in the corner of this site, such as a save that failed. `parts` comes from Platform: each of them takes an element and adds
// what a notice needs to work, such as closing it on Dismiss and telling a screen reader about it.
export const noticeCard: NoticeView = (h, { action, answer, kind, message, parts }) =>
	parts
		.root(h.div.class("notice", kind))
		.children(
			parts.message(h.p).children(message),
			answer !== undefined && parts.answer(h.p).children(answer),
			h.div
				.class("notice-actions")
				.children(
					action !== undefined && parts.action(Button(h, action.label)).disabled(action.pending).on("click", action.press),
					parts.dismiss(Button(h, "Dismiss", { variant: "ghost" })),
				),
		);
