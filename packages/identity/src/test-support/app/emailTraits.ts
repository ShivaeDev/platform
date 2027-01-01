import { Effect } from "effect";
import type { AuthEmail, BetterAuthEmails } from "#server/better-auth/emails.ts";
import { mintPasswordMember } from "#test/app/people.ts";
import { changeSettings } from "#test/app/settings.ts";
import type { State } from "#test/app/state.ts";
import { accounts, app, configured } from "#test/app/story.ts";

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
		if (message._tag === "SignInCode") {
			mail.codes.push(message);
		} else {
			mail.messages.push(message);
		}
	});
}

// A letter with digits needs no page of the app.
export function mailsCodes({ signUp = true } = {}) {
	return app.trait("configured", `people sign in with a code by mail, and ${signUp ? "a new address gets an account" : "nobody signs up"}`, (state) =>
		changeSettings(state.settings, {
			codes: true,
			mount: { emails: { deliver: mailService(state), routes } },
			siblingOrigins: [APP_PAGE],
			signUp: signUp ? undefined : false,
		}),
	);
}

export function sendsEmails(windows: Pick<BetterAuthEmails, "window" | "windows"> = {}) {
	return app.trait("configured", `the app sends the emails of Better Auth, with its own windows ${JSON.stringify(windows)}`, (state) =>
		changeSettings(state.settings, {
			mount: { emails: { deliver: mailService(state), routes, ...windows } },
			options: {
				emailAndPassword: { enabled: true, requireEmailVerification: true },
				user: { changeEmail: { enabled: true, updateEmailWithoutVerification: true } },
			},
			siblingOrigins: [APP_PAGE],
		}),
	);
}

export const confirmsSignUps = configured("the app confirms new accounts by email", { options: { emailVerification: { sendOnSignUp: true } } });

export const linksSignIn = configured("a link that confirms an account signs its owner in", {
	options: { emailVerification: { autoSignInAfterVerification: true } },
});

export const newAddressesConfirmedFirst = configured("an address changes only once the new one is confirmed", {
	options: { user: { changeEmail: { enabled: true } } },
});

export const mailIsDown = app.trait("configured", "the app's mail service is down", ({ mail }) => {
	mail.down = true;
});

export function unconfirmed(...names: string[]) {
	return accounts(names, "hold a password and a session, and have not confirmed their address", (host, name) =>
		mintPasswordMember(host, name, { emailVerified: false }),
	);
}
