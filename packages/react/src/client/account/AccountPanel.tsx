import { Account } from "@shivaedev/identity/generated/Account.ts";
import { AccountRows } from "#client/account/AccountRows.tsx";
import { Rows } from "#client/account/Rows.tsx";
import { QueryView } from "#client/QueryView.ts";
import { useQuery } from "#client/resultState.ts";
import { useClient } from "#client/useClient.ts";

export function AccountPanel() {
	const profile = useQuery(useClient(Account).profile.query());
	return (
		<Rows title="Account">
			<QueryView content={(shown) => <AccountRows profile={shown} />} query={profile} />
		</Rows>
	);
}
