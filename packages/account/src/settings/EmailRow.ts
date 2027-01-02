import { Effect, type Redacted, Schema } from "effect";
import type { Html } from "effect/ui/html";
import type { PageAt } from "@shivaedev/client/ui/needs.ts";
import { BadRequest } from "@shivaedev/errors/taxonomy.ts";
import { form } from "@shivaedev/form/ui/form.ts";
import type { Profile } from "#account.ts";
import { actions } from "#account.ts";
import { pagePath } from "#pageAddress.ts";
import { CurrentPassword, Email } from "#settings/fields.ts";
import { type Known, type ProfileView, profileView } from "#settings/profileView.ts";
import { type Content, settingRow } from "#settings/row.ts";
import { leftDialog } from "#ways/leftDialog.ts";
import { signInAgain } from "#ways/signInAgain.ts";

interface Words {
	readonly verified: boolean;
}

interface Change {
	readonly email: string;
	readonly newEmail: string;
	readonly password?: Redacted.Redacted;
}

const HASH = "change-email";

const changeEmail = {
	name: "Account.changeEmail",
	run: Effect.fnUntraced(function* ({ email, newEmail, ...proof }: Change) {
		if (newEmail.toLowerCase() === email.toLowerCase()) {
			return yield* new BadRequest({ field: "newEmail", message: "That's already your email." });
		}
		yield* (yield* actions).changeEmail.run({ "callbackURL": yield* pagePath, newEmail, ...proof });
		return newEmail;
	}),
};

// The server sends nothing to an address that has an account here, and does not say so.
function sentWords({ email, emailVerified }: Profile, newEmail: string) {
	return emailVerified
		? `If ${newEmail} has no account here yet, a link is on its way to ${email}. Open it to approve the change. The next link goes to ${newEmail}.`
		: `If ${newEmail} has no account here yet, a link is on its way there. Your email changes when you open it.`;
}

const Asked = { email: Schema.String, newEmail: Email };

const PasswordForm = form(
	{ ...changeEmail, payload: Schema.Struct({ ...Asked, password: CurrentPassword }) },
	(own, { save }, { verified }: Words) => [
		own.newEmail("New email", { autocomplete: "email" }),
		own.password("Current password", { autocomplete: "current-password" }),
		save(verified ? "Send approval link" : "Send confirmation link"),
	],
);

const AddressForm = form({ ...changeEmail, payload: Schema.Struct(Asked) }, (own, { save }, { verified }: Words) => [
	own.newEmail("New email", { autocomplete: "email" }),
	save(verified ? "Send approval link" : "Send confirmation link"),
]);

function asks<M>(h: Html.H<M>, { offers, profile }: Known<unknown>, done: (words: string) => M): Content<M> {
	const { email, emailVerified: verified, hasPassword, recentSignIn } = profile;
	if (!(hasPassword || recentSignIn)) {
		return signInAgain(h, { hash: leftDialog(HASH, profile), offers, profile });
	}
	return (hasPassword ? PasswordForm : AddressForm)(h, { email, onDone: (newEmail) => done(sentWords(profile, newEmail)), verified });
}

const Setting = settingRow<Known<unknown>>({
	content: (h, known, { done }) => [asks(h, known, done)],
	description: ({ profile: { email, emailVerified } }) =>
		emailVerified
			? `First you approve the change in an email to ${email}. Then you confirm the new address.`
			: "We send a link to the new address. Your email changes when you open it.",
	hash: ({ profile }) => leftDialog(HASH, profile),
	name: "EmailSetting",
	row: ({ profile: { email, emailVerified } }) => ({ hint: email, label: "Email", value: emailVerified ? undefined : "Not confirmed" }),
	title: () => "Change email",
});

// Where people have passwords, somebody without one has no address to change here, and a server that sends no mail could never confirm another one.
export const EmailRow: ProfileView<unknown, PageAt<"/confirm-email">> = profileView({
	name: "EmailRow",
	view: (h, known: Known<unknown>) =>
		(known.profile.hasPassword || known.offers.codes !== null) && known.offers.changesEmail && Setting(h, { props: known }),
});
