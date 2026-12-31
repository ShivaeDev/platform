import { Schema } from "effect";
import { form } from "@shivaedev/form/ui/form.ts";
import type { AccountAuth } from "#AccountAuth.ts";
import type { Profile } from "#Profile.ts";
import { CurrentPassword, NewPassword } from "#settings/fields.ts";
import { settingRow } from "#settings/settingRow.ts";

export function passwordSetting({ actions: { changePassword } }: AccountAuth) {
	if (changePassword === undefined) {
		return;
	}
	const PasswordForm = form(
		{ ...changePassword, payload: Schema.Struct({ currentPassword: CurrentPassword, newPassword: NewPassword }) },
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
