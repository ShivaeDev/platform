import type { NoticeView } from "@shivaedev/client/ui/noticeView.ts";
import { Button } from "@shivaedev/kit/Button.ts";

export const noticeCard: NoticeView = (h, { action, answer, kind, message, parts }) =>
	parts
		.root(
			h.div.class(
				"bg-card flex translate-x-(--toast-swipe-movement-x) items-center gap-3 rounded-lg border p-3 text-sm shadow-sm",
				kind === "failure" && "text-destructive",
			),
		)
		.children(
			parts.message(h.p.class("flex-1")).children(message),
			answer !== undefined && parts.answer(h.p).children(answer),
			action !== undefined
				&& parts
					.action(Button(h, action.label, { size: "sm", variant: "outline" }))
					.disabled(action.pending)
					.on("click", action.press),
			parts.dismiss(Button(h, "Dismiss", { size: "sm", variant: "ghost" })),
		);
