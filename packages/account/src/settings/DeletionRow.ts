import { Effect, type Redacted, Schema } from "effect";
import type { Html } from "effect/ui/html";
import { endsSession } from "@shivaedev/client/ui/endsSession.ts";
import { appAuth } from "@shivaedev/client/ui/runningApp.ts";
import { form } from "@shivaedev/form/ui/form.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { account } from "#account.ts";
import { destructive } from "#settings/destructive.ts";
import { CurrentPassword, Email } from "#settings/fields.ts";
import { type Known, type ProfileView, profileView } from "#settings/profileView.ts";
import { type Content, settingRow } from "#settings/row.ts";
import { leftDialog } from "#ways/leftDialog.ts";
import { signInAgain } from "#ways/signInAgain.ts";

const HASH = "delete-account";

export interface DeletionWarning {
	// What somebody reads before they delete their account: what goes with it, and what stays.
	readonly warning: string;
}
type Leaver = Known<DeletionWarning>;

interface Asks {
	readonly own: string;
}

const deletes = {
	name: "identity.account.delete",
	run: Effect.fnUntraced(function* (shown: { readonly email?: string; readonly password?: Redacted.Redacted }) {
		const api = yield* account;
		yield* endsSession(yield* appAuth, api.delete.run(shown), "Your account is deleted.");
	}),
};

const PasswordForm = form({ ...deletes, payload: Schema.Struct({ password: CurrentPassword }) }, (asked, { save }) => [
	asked.password("Password", { autocomplete: "current-password" }),
	save("Delete for good", "Deleting…"),
]);

const AddressForm = form({ ...deletes, payload: Schema.Struct({ email: Email }) }, (asked, { save }, { own }: Asks) => [
	asked.email(`Enter ${own}`, { autocomplete: "email" }),
	save("Delete for good", "Deleting…"),
]);

function proof<M>(h: Html.H<M>, { offers, profile }: Leaver): Content<M> {
	if (profile.hasPassword) {
		return PasswordForm(h, { onEmit: { Saved: () => undefined }, props: {} });
	}
	return profile.recentSignIn
		? AddressForm(h, { onEmit: { Saved: () => undefined }, props: { own: profile.email } })
		: signInAgain(h, { hash: leftDialog(HASH, profile), offers, profile });
}

const Setting = settingRow<Leaver>({
	content: (h, leaver, { close }) => [
		destructive(h).children(proof(h, leaver)),
		Button(h, { variant: "ghost" }).on("click", close).children("Keep my account"),
	],
	description: ({ props: { warning } }) => warning,
	hash: ({ profile }) => leftDialog(HASH, profile),
	name: "DeletionSetting",
	row: () => ({ destructive: true, label: "Delete account" }),
	title: () => "Delete your account",
});

export const DeletionRow: ProfileView<DeletionWarning> = profileView({
	name: "DeletionRow",
	view: (h, known: Leaver) => Setting(h, { props: known }),
});
