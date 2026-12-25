import { Effect } from "effect";
import type { AuthEmail, BetterAuthEmails } from "#server/better-auth/emails.ts";
import { mintPasswordMember } from "#test/app/people.ts";
import { type State, started } from "#test/app/state.ts";
import { app, configured } from "#test/app/story.ts";

export const APP_PAGE = "https://app.example.test";
const routes = {
	AccountAlreadyExists: `${APP_PAGE}/sign-in?from=email`,
	ApproveEmailChange: `${APP_PAGE}/approve-the-change`,
	ConfirmAccount: `${APP_PAGE}/confirm-the-account?from=email`,
	ConfirmNewAddress: `${APP_PAGE}/confirm-the-address`,
	ResetPassword: `${APP_PAGE}/new-password?from=email`,
};

// The app logs and traces the whole message, as a careless one would.
function mailService({ holds, mail }: State) {
	return Effect.fn("App.sendMail")(function* (message: AuthEmail) {
		yield* holds.passes("the app's mail service");
		if (mail.down) {
			return yield* Effect.fail({ code: "MAIL_UNAVAILABLE", message: "Mail is unavailable" });
		}
		yield* Effect.logInfo(message);
		yield* Effect.annotateCurrentSpan("email", message);
		mail.messages.push(message);
	});
}

export function sendsEmails(windows: Pick<BetterAuthEmails, "window" | "windows"> = {}) {
	return app.trait("configured", `the app sends the emails of Better Auth, with its own windows ${JSON.stringify(windows)}`, (state) => {
		const { settings } = state;
		settings.siblingOrigins = [APP_PAGE];
		settings.options = {
			...settings.options,
			emailAndPassword: { enabled: true, requireEmailVerification: true },
			user: { changeEmail: { enabled: true, updateEmailWithoutVerification: true } },
		};
		settings.mount = { ...settings.mount, emails: { deliver: mailService(state), routes, ...windows } };
	});
}

export const confirmsSignUps = configured("the app confirms new accounts by email", (settings) => {
	settings.options = { ...settings.options, emailVerification: { sendOnSignUp: true } };
});

export const newAddressesConfirmedFirst = configured("an address changes only once the new one is confirmed", (settings) => {
	settings.options = { ...settings.options, user: { changeEmail: { enabled: true } } };
});

export const mailIsDown = app.trait("configured", "the app's mail service is down", ({ mail }) => {
	mail.down = true;
});

export function unconfirmed(...names: string[]) {
	return app.trait("accounts", `${names.join(" and ")} hold a password and a session, and have not confirmed their address`, function* (state) {
		for (const name of names) {
			state.accounts.set(name, yield* mintPasswordMember(started(state), name, { emailVerified: false }));
		}
	});
}
