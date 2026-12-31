import type { NoticeView } from "@shivaedev/client/ui/noticeView.ts";

export const noticeCard: NoticeView = (h, { about, action, answer, kind, message, parts }) =>
	parts
		.root(h.div.attr("data-notice", kind))
		.children(
			about === "newVersion" && h.strong.children("New version"),
			parts.message(h.p).children(message),
			action !== undefined && parts.action(h.button).disabled(action.pending).on("click", action.press).children(action.label),
			answer !== undefined && parts.answer(h.output).children(answer),
			parts.dismiss(h.button).children("Dismiss"),
		);
