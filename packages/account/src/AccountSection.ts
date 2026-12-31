import type { Router } from "effect/ui";
import type { PageAt } from "@shivaedev/client/ui/needs.ts";
import { Settings } from "@shivaedev/kit/Settings.ts";
import { SettingsGroup } from "@shivaedev/kit/SettingsGroup.ts";
import { Stack } from "@shivaedev/kit/Stack.ts";
import { PasswordRow } from "#PasswordRow.ts";
import { ConfirmationNote } from "#settings/ConfirmationNote.ts";
import { EmailRow } from "#settings/EmailRow.ts";
import { NameRow } from "#settings/NameRow.ts";
import { NewSignInAccountSetting } from "#settings/NewSignInAccount.ts";
import { type ProfileView, profileView } from "#settings/profileView.ts";
import { SignInAccountSetting } from "#settings/SignInAccount.ts";
import { otherAccount } from "#ways/leftDialog.ts";
import { ProviderRefusal } from "#ways/ProviderRefusal.ts";

export const AccountSection: ProfileView<unknown, PageAt<"/confirm-email" | "/reset-password"> | Router.Router> = profileView({
	name: "AccountSection",
	view: (h, { offers, profile }) => {
		const { email, emailVerified, hasPassword, signIns } = profile;
		const last = !hasPassword && signIns.length === 1;
		return Stack(h)
			.style({ gap: "1.5rem" })
			.children(
				// The page's own title already says what these are.
				h.section
					.class("kit-settings")
					.attr("aria-label", "Account")
					.children(
						// The server lets only a confirmed address add another way to sign in.
						!emailVerified && hasPassword && offers.resetsPassword && ConfirmationNote(h, { props: { adds: offers.providers.length > 0, email } }),
						SettingsGroup(h).children(NameRow(h, {}), EmailRow(h, {})),
					),
				Settings(h, { title: "Ways to sign in" }).children(
					ProviderRefusal(h, {}),
					otherAccount(h, profile),
					SettingsGroup(h).children(
						PasswordRow(h, {}),
						signIns.map((own) => SignInAccountSetting(h, { key: own.id, props: { account: own, last } })),
						emailVerified
							&& offers.providers.map((provider) => NewSignInAccountSetting(h, { key: provider.id, props: { offers, profile, provider } })),
					),
				),
			);
	},
});
