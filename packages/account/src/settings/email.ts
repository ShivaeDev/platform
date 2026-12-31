import { Effect, Schema } from "effect";
import { BadRequest } from "@shivaedev/errors/taxonomy.ts";
import { form } from "@shivaedev/form/ui/form.ts";
import type { AccountAuth } from "#AccountAuth.ts";
import type { Profile } from "#Profile.ts";
import { pagePath } from "#pageAddress.ts";
import { CurrentPassword, Email } from "#settings/fields.ts";
import { settingRow } from "#settings/row.ts";

interface Words {
	readonly verified: boolean;
}

function sentWords({ email, emailVerified }: Profile, newEmail: string) {
	return emailVerified
		? `We sent a link to ${email}. Approve the change there, then confirm ${newEmail} from its inbox.`
		: `We sent a link to ${newEmail}. Your email changes when you open it.`;
}

export function emailSetting({ actions: { changeEmail } }: AccountAuth) {
	if (changeEmail === undefined) {
		return;
	}
	const EmailForm = form(
		{
			name: changeEmail.name,
			payload: Schema.Struct({ email: Schema.String, newEmail: Email, password: CurrentPassword }),
			run: Effect.fnUntraced(function* ({ email, newEmail, password }) {
				if (newEmail.toLowerCase() === email.toLowerCase()) {
					return yield* new BadRequest({ field: "newEmail", message: "That's already your email." });
				}
				// The link in the mail brings them back to this page.
				yield* changeEmail.run({ "callbackURL": yield* pagePath, newEmail, password });
				return newEmail;
			}),
		},
		(own, { save }, { verified }: Words) => [
			own.newEmail("New email", { autocomplete: "email" }),
			own.password("Current password", { autocomplete: "current-password" }),
			save(verified ? "Send approval link" : "Send confirmation link", "Sending…"),
		],
	);
	return settingRow<Profile>({
		content: (h, profile, { done }) => [
			EmailForm(h, {
				onEmit: { Saved: ({ value: newEmail }) => done(sentWords(profile, newEmail)) },
				props: { email: profile.email, verified: profile.emailVerified },
			}),
		],
		description: ({ email, emailVerified }) =>
			emailVerified
				? `${email} approves the change first, then the new address confirms it.`
				: "We'll send a confirmation link to the new address. Your email changes when you open it.",
		name: "EmailSetting",
		row: ({ email, emailVerified }) => ({ detail: email, label: "Email", value: emailVerified ? "Confirmed" : "Not confirmed" }),
		title: () => "Change email",
	});
}
