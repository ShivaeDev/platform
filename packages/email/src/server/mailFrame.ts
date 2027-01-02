import type { MailColors, MailLook } from "#server/MailLook.ts";

export interface FramedMail {
	readonly action?: { readonly href: string; readonly label: string };
	readonly code?: string;
	readonly footer?: string;
	readonly heading?: string;
	readonly icon: string;
	readonly lines: readonly string[];
	readonly name: string;
	readonly subject: string;
}

const FONT = "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:16px;line-height:24px";
const TABLE = 'role="presentation" border="0" cellpadding="0" cellspacing="0"';

// Every string arrives escaped. The light colours are inline because some mail programs drop the style element, and with it the dark ones.
// Gmail breaks a long address only through `word-break` in a fixed table, and Outlook for Windows pads the button only through `mso-padding-alt`.
export function mailFrame(
	{ action, code, footer, heading, icon, lines, name, subject }: FramedMail,
	{ dark, light }: Pick<MailLook, "dark" | "light">,
) {
	const words = [
		...(heading === undefined ? [] : [`<p style="margin:0 0 16px;font-size:19px;line-height:26px;font-weight:600">${heading}</p>`]),
		...lines.map((line) => `<p style="margin:0 0 12px">${line}</p>`),
	];
	const asks = [
		...(code === undefined ? [] : [`<p style="margin:20px 0 0;font-size:32px;line-height:40px;font-weight:600;letter-spacing:4px">${code}</p>`]),
		...(action === undefined
			? []
			: [
					`<table ${TABLE} style="margin-top:24px"><tr><td class="button" style="background-color:${light.button};border-radius:10px;mso-padding-alt:12px 20px">`,
					`<a class="button" href="${action.href}" style="display:inline-block;padding:12px 20px;${FONT};font-weight:600;color:${light.buttonText};text-decoration:none;border-radius:10px">${action.label}</a>`,
					"</td></tr></table>",
				]),
	];
	const closing =
		footer === undefined ? [] : [`<p class="quiet" style="margin:20px 0 0;font-size:13px;line-height:20px;color:${light.quietText}">${footer}</p>`];
	return [
		"<!doctype html>",
		'<html lang="en">',
		"<head>",
		'<meta charset="utf-8">',
		'<meta name="viewport" content="width=device-width">',
		'<meta name="color-scheme" content="light dark">',
		'<meta name="supported-color-schemes" content="light dark">',
		`<title>${subject}</title>`,
		`<style>:root{color-scheme:light dark}@media (prefers-color-scheme:dark){${darkRules(dark)}}</style>`,
		"</head>",
		`<body class="page" style="margin:0;background-color:${light.background}">`,
		`<table class="page" ${TABLE} width="100%" style="background-color:${light.background}"><tr><td align="center" style="padding:20px 12px">`,
		`<table class="card" ${TABLE} width="100%" style="table-layout:fixed;max-width:480px;background-color:${light.card};border-radius:16px"><tr>`,
		`<td class="words" align="left" style="padding:24px;${FONT};color:${light.text};overflow-wrap:anywhere;word-break:break-word">`,
		`<p style="margin:0 0 20px;font-weight:600"><img src="${icon}" alt="" width="28" height="28" style="vertical-align:middle;margin-right:10px;border-radius:6px">${name}</p>`,
		...words,
		...asks,
		...closing,
		"</td></tr></table>",
		"</td></tr></table>",
		"</body>",
		"</html>",
	].join("\n");
}

function darkRules({ background, button, buttonText, card, quietText, text }: MailColors) {
	return [
		`.page{background-color:${background}!important}`,
		`.card{background-color:${card}!important}`,
		`.words{color:${text}!important}`,
		`.button{background-color:${button}!important;color:${buttonText}!important}`,
		`.quiet{color:${quietText}!important}`,
	].join("");
}
