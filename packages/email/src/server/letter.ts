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

interface Words {
	readonly footer?: string | LetterLink;
	readonly heading?: string;
	readonly lines: readonly LetterLine[];
	readonly replyTo?: string;
	readonly subject: string;
	readonly to: string;
}

// Each mail asks for one thing: press the button, or type the code where it was asked for.
export type Letter = Words & ({ readonly action: LetterLink; readonly code?: never } | { readonly action?: never; readonly code: string });

// A subject is one line, and an app may put something into it that a person typed.
export const writeEmail = Effect.fnUntraced(function* ({ action, code, footer, heading, lines, replyTo, subject: typed, to }: Letter) {
	const subject = typed.replaceAll(/\p{Cc}+/gu, " ");
	const from = yield* emailSender;
	const { origin } = yield* publicOrigin;
	const look = yield* MailLook;
	const link = action === undefined ? undefined : { href: new URL(action.path, origin).href, label: action.label };
	const closing = footer === undefined ? undefined : written(footer, origin);
	return {
		from,
		html: mailFrame(
			{
				icon: escapeHtml(new URL(look.icon, origin).href),
				lines: lines.map(htmlLine),
				name: escapeHtml(look.name),
				subject: escapeHtml(subject),
				...(link === undefined ? {} : { action: { href: escapeHtml(link.href), label: escapeHtml(link.label) } }),
				...(code === undefined ? {} : { code: escapeHtml(code) }),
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
			link === undefined ? (code ?? "") : `${link.label}: ${link.href}`,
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
