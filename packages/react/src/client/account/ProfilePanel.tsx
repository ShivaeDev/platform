import { Account } from "@shivaedev/identity/generated/Account.ts";
import { ProfileRows } from "#client/account/ProfileRows.tsx";
import { Rows } from "#client/account/Rows.tsx";
import { WaysPanel } from "#client/account/WaysPanel.tsx";
import { QueryView } from "#client/QueryView.ts";
import { useQuery } from "#client/resultState.ts";
import { useClient } from "#client/useClient.ts";

export function ProfilePanel() {
	const profile = useQuery(useClient(Account).profile.query());
	return (
		<>
			<Rows title="Account">
				<QueryView content={(shown) => <ProfileRows profile={shown} />} query={profile} />
			</Rows>
			<WaysPanel profile={profile.data} />
		</>
	);
}
