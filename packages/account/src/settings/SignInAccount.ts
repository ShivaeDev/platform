import { Effect } from "effect";
import { send } from "@shivaedev/client/ui/send.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { account as accountContract, type SignInAccount } from "#account.ts";
import { settingRow } from "#settings/row.ts";

interface Shown {
	readonly account: SignInAccount;
	readonly last: boolean;
}

const removeSignIn = {
	name: "identity.account.removeSignIn",
	run: (input: { readonly id: string }) => Effect.flatMap(accountContract, (api) => api.removeSignIn.run(input)),
};

export const SignInAccountSetting = settingRow<Shown>({
	content: (h, { account: { id, name }, last }, { done }) => [
		!last && Button(h, `Remove ${name}`, { asks: false, onDone: done(), runs: send(removeSignIn, { id }), variant: "destructive" }),
	],
	description: ({ account: { email, name }, last }) =>
		last
			? "This is your only way to sign in. Add another one first to remove it."
			: `You can then no longer sign in with ${email ?? name}. Your account stays.`,
	name: "SignInAccountSetting",
	row: ({ account: { email, name } }) => ({ hint: email, label: name }),
	title: ({ account: { name } }) => name,
});
