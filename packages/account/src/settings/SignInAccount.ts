import { Effect, Schema } from "effect";
import { form } from "@shivaedev/form/ui/form.ts";
import { account as accountContract, type SignInAccount } from "#account.ts";
import { destructive } from "#settings/destructive.ts";
import { settingRow } from "#settings/row.ts";

interface Shown {
	readonly account: SignInAccount;
	readonly last: boolean;
}

interface Named {
	readonly provider: string;
}

const removeSignIn = {
	name: "identity.account.removeSignIn",
	payload: Schema.Struct({ id: Schema.String }),
	run: (input: { readonly id: string }) => Effect.flatMap(accountContract, (api) => api.removeSignIn.run(input)),
};

const RemoveForm = form(removeSignIn, (_, { save }, { provider }: Named) => [save(`Remove ${provider}`, "Removing…")]);

export const SignInAccountSetting = settingRow<Shown>({
	content: (h, { account: { id, name }, last }, { done }) => [
		!last && destructive(h).children(RemoveForm(h, { onEmit: { Saved: () => done() }, props: { id, provider: name } })),
	],
	description: ({ account: { email, name }, last }) =>
		last
			? "This is your only way to sign in. Add another one first to remove it."
			: `You can then no longer sign in with ${email ?? name}. Your account stays.`,
	name: "SignInAccountSetting",
	row: ({ account: { email, name } }) => ({ detail: email ?? undefined, label: name }),
	title: ({ account: { name } }) => name,
});
