import { Schema } from "effect";
import { endsSession } from "@shivaedev/client/ui/endsSession.ts";
import { form } from "@shivaedev/form/ui/form.ts";
import type { SignInOffers } from "@shivaedev/identity/signInOffers.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import type { AccountAuth } from "#AccountAuth.ts";
import type { AccountClient, Profile } from "#Profile.ts";
import { destructive } from "#settings/destructive.ts";
import { CurrentPassword, Email } from "#settings/fields.ts";
import { type Content, settingRow } from "#settings/settingRow.ts";
import { signInAgain } from "#ways/signInAgain.ts";

const HASH = "delete-account";

interface Leaver {
	readonly offers: SignInOffers;
	readonly profile: Profile;
}

interface Asks {
	readonly own: string;
}

// `goes` says what is deleted with the account.
export function deletionSetting(account: AccountClient, auth: AccountAuth, goes: string) {
	const { name, run } = account.delete;
	const deletes = {
		name,
		run: (given: Parameters<typeof run>[0]) => endsSession(auth, run(given), "Your account and everything in it is deleted."),
	};
	const PasswordForm = form({ ...deletes, payload: Schema.Struct({ password: CurrentPassword }) }, (asked, { save }) => [
		asked.password("Password", { autocomplete: "current-password" }),
		save("Delete for good", "Deleting…"),
	]);
	const AddressForm = form({ ...deletes, payload: Schema.Struct({ email: Email }) }, (asked, { save }, { own }: Asks) => [
		asked.email(`Enter ${own}`, { autocomplete: "email" }),
		save("Delete for good", "Deleting…"),
	]);
	const SignInAgain = signInAgain(auth);
	function proof<M>(h: Parameters<typeof SignInAgain<M>>[0], { offers, profile }: Leaver): Content<M> {
		if (profile.hasPassword) {
			return PasswordForm(h, { onEmit: { Saved: () => undefined }, props: {} });
		}
		return profile.recentSignIn
			? AddressForm(h, { onEmit: { Saved: () => undefined }, props: { own: profile.email } })
			: SignInAgain(h, { hash: HASH, offers, profile });
	}
	return settingRow<Leaver>({
		content: (h, leaver, { close }) => [
			destructive(h).children(proof(h, leaver)),
			Button(h, { variant: "ghost" }).on("click", close).children("Keep my account"),
		],
		description: () => goes,
		hash: () => HASH,
		name: "DeletionSetting",
		row: () => ({ label: "Delete account" }),
		title: () => "Delete your account",
	});
}
