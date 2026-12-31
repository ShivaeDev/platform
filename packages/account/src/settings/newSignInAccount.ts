import { Effect, Schema } from "effect";
import { pageForRefusal } from "@shivaedev/client/ways/pageForRefusal.ts";
import { form } from "@shivaedev/form/ui/form.ts";
import type { SignInOffers } from "@shivaedev/identity/signInOffers.ts";
import type { AccountAuth } from "#AccountAuth.ts";
import { pageAddress } from "#adapters/pageAddress.ts";
import type { Profile } from "#Profile.ts";
import { CurrentPassword } from "#settings/fields.ts";
import { settingRow } from "#settings/settingRow.ts";
import { signInAgain } from "#ways/signInAgain.ts";

interface Offered {
	readonly offers: SignInOffers;
	readonly profile: Profile;
	readonly provider: SignInOffers["providers"][number];
}

interface Named {
	readonly name: string;
}

function hashOf({ provider }: Offered) {
	return `add-${provider.id}`;
}

function labelOf({ profile, provider: { id, name } }: Offered) {
	return profile.signIns.some(({ provider }) => provider === id) ? `Add another ${name} account` : `Add ${name}`;
}

export function newSignInAccountSetting(auth: AccountAuth) {
	const { addSignIn } = auth.actions;
	if (addSignIn === undefined) {
		return;
	}
	const SignInAgain = signInAgain(auth);
	const leaves = {
		name: addSignIn.name,
		run: (input: { readonly password?: typeof CurrentPassword.Type; readonly provider: string }) =>
			Effect.suspend(() => {
				const { href, pathname } = pageAddress();
				return addSignIn.run({ ...input, "callbackURL": pathname, "errorCallbackURL": pageForRefusal(href) });
			}),
	};
	const PasswordForm = form(
		{ ...leaves, payload: Schema.Struct({ password: CurrentPassword, provider: Schema.String }) },
		(own, { save }, { name }: Named) => [
			own.password("Current password", { autocomplete: "current-password" }),
			save(`Go to ${name}`, "One moment…"),
		],
	);
	const LeaveForm = form({ ...leaves, payload: Schema.Struct({ provider: Schema.String }) }, (_, { save }, { name }: Named) => [
		save(`Go to ${name}`, "One moment…"),
	]);
	return settingRow<Offered>({
		content: (h, offered, { close }) => {
			const { offers, profile, provider } = offered;
			if (!(profile.hasPassword || profile.recentSignIn)) {
				return [SignInAgain(h, { hash: hashOf(offered), offers, profile })];
			}
			const given = { onEmit: { Saved: () => close }, props: { name: provider.name, provider: provider.id } };
			return [profile.hasPassword ? PasswordForm(h, given) : LeaveForm(h, given)];
		},
		description: ({ provider: { name } }) => `You choose your ${name} account next. It may have another address than yours here.`,
		hash: hashOf,
		name: "NewSignInAccountSetting",
		row: (offered) => ({ label: labelOf(offered) }),
		title: labelOf,
	});
}
