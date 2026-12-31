import type { FeedbackEntry } from "#feedbackEntry.ts";

export function answerTo({ fromEmail, text }: FeedbackEntry): string {
	const quoted = text.split("\n").map((line) => `> ${line}`);
	const body = ["", "", "You wrote:", ...quoted].join("\r\n");
	return `mailto:${encodeURIComponent(fromEmail)}?subject=${encodeURIComponent("Your feedback")}&body=${encodeURIComponent(body)}`;
}
