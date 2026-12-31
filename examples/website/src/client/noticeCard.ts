import type { NoticeView } from "@shivaedev/client/ui/noticeView.ts";
import { Button } from "@shivaedev/kit/Button.ts";

export const noticeCard: NoticeView = (h, { action, answer, kind, message, parts }) =>
	parts
		.root(h.div.class("notice", kind))
		.children(
			parts.message(h.p).children(message),
			answer !== undefined && parts.answer(h.p).children(answer),
			h.div.children(
				action !== undefined && parts.action(Button(h)).disabled(action.pending).on("click", action.press).children(action.label),
				parts.dismiss(Button(h, { variant: "ghost" })).children("Dismiss"),
			),
		);
