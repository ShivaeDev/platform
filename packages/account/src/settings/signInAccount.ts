import { form } from "@shivaedev/form/ui/form.ts";
import type { AccountClient, SignInAccount } from "#Profile.ts";
import { destructive } from "#settings/destructive.ts";
import { settingRow } from "#settings/settingRow.ts";

interface Shown {
	readonly account: SignInAccount;
	readonly last: boolean;
}

interface Named {
	readonly provider: string;
}

export function signInAccountSetting({ removeSignIn }: AccountClient) {
	const RemoveForm = form(removeSignIn, (_, { save }, { provider }: Named) => [save(`Remove ${provider}`, "Removing…")]);
	return settingRow<Shown>({
		content: (h, { account: { id, name }, last }, { done }) => [
			!last && destructive(h).children(RemoveForm(h, { onEmit: { Saved: () => done() }, props: { id, provider: name } })),
		],
		description: ({ account: { email, name }, last }) =>
			last
				? "This is your only way to sign in. Add another one before you remove it."
				: `You can then no longer sign in with ${email ?? name}. Your account stays.`,
		name: "SignInAccountSetting",
		row: ({ account: { email, name } }) => ({ detail: email ?? undefined, label: name }),
		title: ({ account: { name } }) => name,
	});
}
