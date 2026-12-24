import { Effect } from "effect";
import { publicOrigin } from "@shivaedev/environment/publicOrigin.ts";
import type { Email } from "#Email.ts";
import { emailSender } from "#server/emailSender.ts";

export interface LetterLink {
	readonly label: string;
	readonly path: string;
}

export interface Letter {
	readonly action: LetterLink;
	readonly footer?: string | LetterLink;
	readonly lines: readonly string[];
	readonly replyTo?: string;
	readonly subject: string;
	readonly to: string;
}

export interface EmailLayoutParts {
	readonly action: { readonly href: string; readonly label: string };
	readonly body: string;
	readonly footer?: string;
	readonly subject: string;
}

export type EmailLayout = (parts: EmailLayoutParts) => string;

export const writeEmail = Effect.fnUntraced(function* ({ action, footer, lines, replyTo, subject, to }: Letter, layout: EmailLayout = plainLayout) {
	const from = yield* emailSender;
	const { origin } = yield* publicOrigin;
	const href = new URL(action.path, origin).href;
	const closing = footer === undefined ? undefined : written(footer, origin);
	return {
		from,
		html: layout({
			action: { href: escapeHtml(href), label: escapeHtml(action.label) },
			body: lines.map((line) => `<p>${escapeHtml(line).replaceAll("\n", "<br>")}</p>`).join("\n"),
			...(closing === undefined ? {} : { footer: closing.html }),
			subject: escapeHtml(subject),
		}),
		...(replyTo === undefined ? {} : { replyTo }),
		subject,
		text: [...lines, "", `${action.label}: ${href}`, ...(closing === undefined ? [] : ["", closing.text])].join("\n"),
		to,
	} satisfies Email;
});

function written(footer: string | LetterLink, origin: string) {
	if (typeof footer === "string") {
		return { html: escapeHtml(footer), text: footer };
	}
	const { href } = new URL(footer.path, origin);
	return { html: `<a href="${escapeHtml(href)}">${escapeHtml(footer.label)}</a>`, text: `${footer.label}: ${href}` };
}

function plainLayout({ action, body, footer }: EmailLayoutParts) {
	const opening = body === "" ? [] : [body];
	const closing = footer === undefined ? [] : [`<p>${footer}</p>`];
	return [...opening, `<p><a href="${action.href}">${action.label}</a></p>`, ...closing].join("\n");
}

function escapeHtml(value: string) {
	return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}
