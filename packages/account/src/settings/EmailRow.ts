import { Effect, type Redacted, Schema } from "effect";
import type { PageAt } from "@shivaedev/client/ui/needs.ts";
import { BadRequest } from "@shivaedev/errors/taxonomy.ts";
import { form } from "@shivaedev/form/ui/form.ts";
import type { Profile } from "#account.ts";
import { actions } from "#account.ts";
import { pagePath } from "#pageAddress.ts";
import { CurrentPassword, Email } from "#settings/fields.ts";
import { type ProfileView, profileView } from "#settings/profileView.ts";
import { settingRow } from "#settings/row.ts";

interface Words {
	readonly verified: boolean;
}

interface Change {
	readonly email: string;
	readonly newEmail: string;
	readonly password: Redacted.Redacted;
}

const changeEmail = {
	name: "Account.changeEmail",
	payload: Schema.Struct({ email: Schema.String, newEmail: Email, password: CurrentPassword }),
	run: Effect.fnUntraced(function* ({ email, newEmail, password }: Change) {
		if (newEmail.toLowerCase() === email.toLowerCase()) {
			return yield* new BadRequest({ field: "newEmail", message: "That's already your email." });
		}
		yield* (yield* actions).changeEmail.run({ "callbackURL": yield* pagePath, newEmail, password });
		return newEmail;
	}),
};

// The server sends nothing to an address that has an account here, and does not say so.
function sentWords({ email, emailVerified }: Profile, newEmail: string) {
	return emailVerified
		? `If ${newEmail} has no account here yet, a link is on its way to ${email}. Open it to approve the change. The next link goes to ${newEmail}.`
		: `If ${newEmail} has no account here yet, a link is on its way there. Your email changes when you open it.`;
}

const EmailForm = form(changeEmail, (own, { save }, { verified }: Words) => [
	own.newEmail("New email", { autocomplete: "email" }),
	own.password("Current password", { autocomplete: "current-password" }),
	save(verified ? "Send approval link" : "Send confirmation link", "Sending…"),
]);

const Setting = settingRow<Profile>({
	content: (h, profile, { done }) => [
		EmailForm(h, {
			onEmit: { Saved: ({ value: newEmail }) => done(sentWords(profile, newEmail)) },
			props: { email: profile.email, verified: profile.emailVerified },
		}),
	],
	description: ({ email, emailVerified }) =>
		emailVerified
			? `First you approve the change in a mail to ${email}. Then you confirm the new address.`
			: "We send a link to the new address. Your email changes when you open it.",
	name: "EmailSetting",
	row: ({ email, emailVerified }) => ({ detail: email, label: "Email", value: emailVerified ? undefined : "Not confirmed" }),
	title: () => "Change email",
});

// Somebody without a password has no address to change here, and a server that sends no mail could never confirm another one.
export const EmailRow: ProfileView<unknown, PageAt<"/confirm-email">> = profileView({
	name: "EmailRow",
	view: (h, { offers, profile }) => profile.hasPassword && offers.changesEmail && Setting(h, { props: profile }),
});
