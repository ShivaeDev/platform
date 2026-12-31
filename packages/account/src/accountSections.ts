import { queryView } from "@shivaedev/client/ui/queryView.ts";
import { Settings } from "@shivaedev/kit/Settings.ts";
import { SettingsGroup } from "@shivaedev/kit/SettingsGroup.ts";
import { Stack } from "@shivaedev/kit/Stack.ts";
import type { AccountAuth } from "#AccountAuth.ts";
import type { AccountClient } from "#Profile.ts";
import { deletionSetting } from "#settings/deletion.ts";
import { downloadRow } from "#settings/downloadRow.ts";
import { emailSetting } from "#settings/email.ts";
import { nameSetting } from "#settings/name.ts";
import { newSignInAccountSetting } from "#settings/newSignInAccount.ts";
import { firstPasswordSetting, passwordSetting } from "#settings/password.ts";
import { signInAccountSetting } from "#settings/signInAccount.ts";
import { unconfirmedNote } from "#settings/unconfirmedNote.ts";
import { offersOf } from "#ways/offersOf.ts";
import { providerRefusal } from "#ways/providerRefusal.ts";

export interface AccountSectionsOptions {
	readonly account: AccountClient;
	readonly auth: AccountAuth;
	readonly goes: string;
}

// The parts of an account page. A guest has nothing to change and nothing to take along, so they see neither.
export function accountSections({ account, auth, goes }: AccountSectionsOptions) {
	const offers = offersOf(auth);
	function queries() {
		return { offers, profile: account.profile.query() };
	}
	const Deletion = deletionSetting(account, auth, goes);
	const Download = downloadRow(account);
	const Email = emailSetting(auth);
	const FirstPassword = firstPasswordSetting(auth);
	const Name = nameSetting(auth);
	const NewSignInAccount = newSignInAccountSetting(auth);
	const Password = passwordSetting(auth);
	const SignInAccount = signInAccountSetting(account);
	const Unconfirmed = unconfirmedNote(auth);

	const AccountSection = queryView({
		name: "AccountSection",
		queries,
		view: (h, { offers: offered, profile }) => {
			const { email, emailVerified, hasPassword, isGuest, signIns } = profile;
			const last = !hasPassword && signIns.length === 1;
			// The server lets only a confirmed address add one.
			const addable = emailVerified ? offered.providers : [];
			return (
				!isGuest
				&& Stack(h).children(
					Settings(h, { title: "Account" }).children(
						hasPassword && !emailVerified && Unconfirmed?.(h, { props: { email } }),
						SettingsGroup(h).children(Name?.(h, { props: profile }), hasPassword && Email?.(h, { props: profile })),
					),
					Settings(h, { title: "Ways to sign in" }).children(
						providerRefusal(h),
						SettingsGroup(h).children(
							hasPassword ? Password?.(h, { props: profile }) : offered.password && FirstPassword?.(h, { props: profile }),
							signIns.map((own) => SignInAccount(h, { key: own.id, props: { account: own, last } })),
							addable.map((provider) => NewSignInAccount?.(h, { key: provider.id, props: { offers: offered, profile, provider } })),
						),
					),
				)
			);
		},
	});

	const DataSection = queryView({
		name: "DataSection",
		queries,
		view: (h, { offers: offered, profile }) =>
			!profile.isGuest
			&& Settings(h, { title: "Your data" }).children(
				SettingsGroup(h).children(Download(h, {}), Deletion(h, { props: { offers: offered, profile } })),
			),
	});

	return { AccountSection, DataSection };
}
