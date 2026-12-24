import { Context } from "effect";

export interface MailColors {
	readonly background: string;
	readonly button: string;
	readonly buttonText: string;
	readonly card: string;
	readonly quietText: string;
	readonly text: string;
}

export interface MailLook {
	readonly dark: MailColors;
	// The path of a PNG in the app, because mail programs do not draw SVG.
	readonly icon: string;
	readonly light: MailColors;
	readonly name: string;
}

// mailerLayer asks every app for its look, so only a story's own mailer leaves this one in place.
export const MailLook = Context.Reference<MailLook>("@shivaedev/email/MailLook", {
	defaultValue: () => ({
		dark: { background: "#0a0a0a", button: "#e5e5e5", buttonText: "#171717", card: "#171717", quietText: "#a1a1a1", text: "#fafafa" },
		icon: "/app-icon.png",
		light: { background: "#f5f5f5", button: "#171717", buttonText: "#fafafa", card: "#ffffff", quietText: "#737373", text: "#0a0a0a" },
		name: "Example",
	}),
});
