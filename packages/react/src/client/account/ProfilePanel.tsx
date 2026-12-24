import { Option } from "effect";
import type { ReactNode } from "react";
import { Account } from "@shivaedev/identity/generated/Account.ts";
import { ProfileRows } from "#client/account/ProfileRows.tsx";
import { Note, Rows } from "#client/account/Rows.tsx";
import { WaysPanel } from "#client/account/WaysPanel.tsx";
import { QueryView } from "#client/QueryView.ts";
import { useQuery } from "#client/resultState.ts";
import { useClient } from "#client/useClient.ts";

export function ProfilePanel({ forGuest }: { readonly forGuest: ReactNode }) {
	const profile = useQuery(useClient(Account).profile.query());
	if (Option.exists(profile.data, ({ isGuest }) => isGuest)) {
		return <GuestNote>{forGuest}</GuestNote>;
	}
	return (
		<>
			<Rows title="Account">
				<QueryView content={(shown) => <ProfileRows profile={shown} />} query={profile} />
			</Rows>
			<WaysPanel profile={profile.data} />
		</>
	);
}

function GuestNote({ children }: { readonly children: ReactNode }) {
	if (children === undefined) {
		return null;
	}
	return (
		<Rows title="Account">
			<Note>{children}</Note>
		</Rows>
	);
}
