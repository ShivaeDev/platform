import { Redacted } from "effect";
import type { AuthEmailJob } from "#authEmailJobs.ts";

export interface AuthEmailCopy {
	readonly action: string;
	readonly footer?: string;
	readonly lines: readonly string[];
	readonly subject: string;
}

// The code stands large between the lines and the footer. There is no button, because the code belongs on the page that is open already.
export type CodeEmailCopy = Omit<AuthEmailCopy, "action">;

export interface MailedApp {
	readonly name: string;
	readonly site: string;
}

export type AuthEmailKind = AuthEmailJob["kind"];

export type AuthEmailCopies = {
	readonly [TKind in AuthEmailKind]: (
		message: AuthEmailJob & { readonly kind: TKind },
		app: MailedApp,
	) => TKind extends "SignInCode" ? CodeEmailCopy : AuthEmailCopy;
};

export const defaultAuthEmailCopy: AuthEmailCopies = {
	AccountAlreadyExists: () => ({
		action: "Sign in",
		footer: "If this was not you, you can ignore this email.",
		lines: ["Someone tried to create an account with this email address, but you already have one."],
		subject: "Sign in to your account",
	}),
	ApproveEmailChange: ({ newEmail }) => ({
		action: "Approve the change",
		footer: "If you did not ask for this, ignore this email and your address stays the same.",
		lines: [
			`Someone asked to change your account's email address to ${newEmail}.`,
			"Approve it and we will send a confirmation link to the new address.",
		],
		subject: "Approve your email change",
	}),
	ConfirmAccount: () => ({
		action: "Confirm your account",
		footer: "If you did not create an account, you can ignore this email.",
		lines: ["Confirm this email address to finish setting up your account."],
		subject: "Confirm your account",
	}),
	ConfirmNewAddress: () => ({
		action: "Confirm this address",
		footer: "If you did not ask to change your email address, you can ignore this email.",
		lines: ["Confirm this address to make it your account's sign-in email."],
		subject: "Confirm your new email address",
	}),
	MoreCodes: (_, { name }) => ({
		action: "Get more codes",
		lines: [
			"Somebody asked for many codes for your address. If it was not you, you can ignore this email.",
			"Do you want to sign in, and the page says that we sent many codes already? Open this link in the same browser and ask again.",
		],
		subject: `More codes for ${name}`,
	}),
	ResetPassword: () => ({
		action: "Choose a new password",
		footer: "If you did not ask to reset your password, ignore this email and your password stays the same.",
		lines: ["Use this link to choose a new password."],
		subject: "Reset your password",
	}),
	// A copy of the page can pass the code on to the real one. So the mail names the site, and not only "the page where you asked".
	SignInCode: ({ code }, { name, site }) => ({
		footer: "If you did not ask for it, you can ignore this email.",
		lines: [
			`Type this code only on ${site}, on the page where you asked for it. It works for 10 minutes.`,
			"Never tell it to anyone, not even to us.",
		],
		subject: `${Redacted.value(code)} is your code for ${name}`,
	}),
};
