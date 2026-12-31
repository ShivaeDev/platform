import { Effect, type Redacted, Schema } from "effect";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { PageRegistry } from "@shivaedev/client/ui/visitor.ts";
import { form } from "@shivaedev/form/ui/form.ts";
import type { AccountAuth } from "#AccountAuth.ts";
import type { Profile } from "#Profile.ts";
import { CurrentPassword, NewPassword } from "#settings/fields.ts";
import { settingRow } from "#settings/row.ts";

interface Passwords {
	readonly currentPassword: Redacted.Redacted;
	readonly newPassword: Redacted.Redacted;
}

export function passwordSetting({ actions: { changePassword }, session }: AccountAuth) {
	if (changePassword === undefined) {
		return;
	}
	const { name, run } = changePassword;
	// A new password brings this browser a new session, and what the person does next needs the page to know it.
	const change = Effect.fnUntraced(function* (passwords: Passwords) {
		yield* run(passwords);
		yield* Effect.ignore(Effect.provideService(session.refresh, AtomRegistry.AtomRegistry, yield* PageRegistry));
	});
	const PasswordForm = form(
		{ name, payload: Schema.Struct({ currentPassword: CurrentPassword, newPassword: NewPassword }), run: change },
		(own, { save }) => [
			own.currentPassword("Current password", { autocomplete: "current-password" }),
			own.newPassword("New password", { autocomplete: "new-password" }),
			save("Change password", "Changing…"),
		],
	);
	return settingRow<Profile>({
		content: (h, _, { done }) => [
			PasswordForm(h, { onEmit: { Saved: () => done("Password changed. Your other devices are signed out.") }, props: {} }),
		],
		description: () => "Changing your password signs you out on your other devices.",
		name: "PasswordSetting",
		row: () => ({ label: "Password" }),
		title: () => "Change password",
	});
}

// Somebody who came with a provider gets a password by mail, which shows that the address is theirs.
export function firstPasswordSetting({ actions: { requestPasswordReset } }: AccountAuth) {
	if (requestPasswordReset === undefined) {
		return;
	}
	const LinkForm = form({ ...requestPasswordReset, payload: Schema.Struct({ email: Schema.String }) }, (_, { save }) => [
		save("Send link", "Sending…"),
	]);
	return settingRow<Profile>({
		content: (h, { email }, { done }) => [
			LinkForm(h, { onEmit: { Saved: () => done(`We sent a link to ${email}. Open it to choose your password.`) }, props: { email } }),
		],
		description: ({ email }) => `We send a link to ${email}. You choose the password there. Then you are signed out everywhere and sign in again.`,
		name: "FirstPasswordSetting",
		row: () => ({ detail: "Not set", label: "Password" }),
		title: () => "Set a password",
	});
}
