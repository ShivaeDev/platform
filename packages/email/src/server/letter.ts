import { Effect } from "effect";
import { publicOrigin } from "@shivaedev/environment/publicOrigin.ts";
import type { Email } from "#Email.ts";
import { emailSender } from "#server/emailSender.ts";
import { MailLook } from "#server/MailLook.ts";
import { mailFrame } from "#server/mailFrame.ts";

export interface LetterLink {
	readonly label: string;
	readonly path: string;
}

export type LetterLine = string | { readonly bold: string; readonly rest: string };

export interface Letter {
	readonly action: LetterLink;
	readonly footer?: string | LetterLink;
	readonly heading?: string;
	readonly lines: readonly LetterLine[];
	readonly replyTo?: string;
	readonly subject: string;
	readonly to: string;
}

// A subject is one line, and an app may put something into it that a person typed.
export const writeEmail = Effect.fnUntraced(function* ({ action, footer, heading, lines, replyTo, subject: typed, to }: Letter) {
	const subject = typed.replaceAll(/\p{Cc}+/gu, " ");
	const from = yield* emailSender;
	const { origin } = yield* publicOrigin;
	const look = yield* MailLook;
	const href = new URL(action.path, origin).href;
	const closing = footer === undefined ? undefined : written(footer, origin);
	return {
		from,
		html: mailFrame(
			{
				action: { href: escapeHtml(href), label: escapeHtml(action.label) },
				icon: escapeHtml(new URL(look.icon, origin).href),
				lines: lines.map(htmlLine),
				name: escapeHtml(look.name),
				subject: escapeHtml(subject),
				...(closing === undefined ? {} : { footer: closing.html }),
				...(heading === undefined ? {} : { heading: escapeHtml(heading) }),
			},
			look,
		),
		...(replyTo === undefined ? {} : { replyTo }),
		subject,
		text: [
			...(heading === undefined ? [] : [heading]),
			...lines.map((line) => (typeof line === "string" ? line : `${line.bold}${line.rest}`)),
			"",
			`${action.label}: ${href}`,
			...(closing === undefined ? [] : ["", closing.text]),
		].join("\n"),
		to,
	} satisfies Email;
});

function written(footer: string | LetterLink, origin: string) {
	if (typeof footer === "string") {
		return { html: escapeHtml(footer), text: footer };
	}
	const { href } = new URL(footer.path, origin);
	return { html: `<a href="${escapeHtml(href)}" style="color:inherit">${escapeHtml(footer.label)}</a>`, text: `${footer.label}: ${href}` };
}

function htmlLine(line: LetterLine) {
	return typeof line === "string"
		? escapeHtml(line).replaceAll("\n", "<br>")
		: `<strong style="font-weight:600">${escapeHtml(line.bold)}</strong>${escapeHtml(line.rest)}`;
}

function escapeHtml(value: string) {
	return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}
