import { Effect, type Redacted, Schema } from "effect";
import type { PageAt } from "@shivaedev/client/ui/needs.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import { form } from "@shivaedev/form/ui/form.ts";
import { receivesNoMail } from "@shivaedev/identity/receivesNoMail.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import type { Profile } from "#account.ts";
import { actions, refreshSession } from "#account.ts";
import { CurrentPassword, NewPassword } from "#settings/fields.ts";
import { type ProfileView, profileView } from "#settings/profileView.ts";
import { settingRow } from "#settings/row.ts";
import { username } from "#settings/username.ts";

interface Passwords {
	readonly currentPassword: Redacted.Redacted;
	readonly newPassword: Redacted.Redacted;
}

const changePassword = {
	name: "Account.changePassword",
	payload: Schema.Struct({ currentPassword: CurrentPassword, newPassword: NewPassword }),
	// A new password brings this browser a new session, and what the person does next needs the page to know it.
	run: Effect.fnUntraced(function* (passwords: Passwords) {
		yield* (yield* actions).changePassword.run(passwords);
		yield* refreshSession;
	}),
};

const PasswordForm = form(changePassword, (own, { h, save }, { email }: Pick<Profile, "email">) => [
	username(h, email),
	own.currentPassword("Current password", { autocomplete: "current-password" }),
	own.newPassword("New password", { autocomplete: "new-password" }),
	save("Change password"),
]);

const PasswordSetting = settingRow<Profile>({
	content: (h, { email }, { done }) => [PasswordForm(h, { email, onDone: done("Password changed. Your other devices are signed out.") })],
	description: () => "Changing your password signs you out on your other devices and disconnects your programs.",
	name: "PasswordSetting",
	row: () => ({ label: "Password" }),
	title: () => "Change password",
});

const requestPasswordReset = {
	name: "Account.requestPasswordReset",
	run: (input: { readonly email: string }) => Effect.flatMap(actions, (own) => own.requestPasswordReset.run(input)),
};

const FirstPassword = settingRow<Profile>({
	content: (h, { email }, { done }) => [
		Button(h, "Send link", {
			onDone: done(`We sent a link to ${email}. Open it to choose your password.`),
			runs: send(requestPasswordReset, { email }),
		}),
	],
	description: ({ email }) => `We send a link to ${email}. You choose the password there. Then you are signed out everywhere and sign in again.`,
	name: "FirstPasswordSetting",
	row: () => ({ hint: "Not set", label: "Password" }),
	title: () => "Set a password",
});

// The account section uses this one, because an app with codes has no page for a new password. An app that forgets that page is not told here.
export const ownPassword = profileView({
	name: "PasswordRow",
	view: (h, { offers, profile }) =>
		profile.hasPassword
			? PasswordSetting(h, { props: profile })
			: offers.resetsPassword && !receivesNoMail(profile.email) && FirstPassword(h, { props: profile }),
});

export const PasswordRow: ProfileView<unknown, PageAt<"/reset-password">> = ownPassword;
