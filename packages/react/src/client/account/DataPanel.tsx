import { Effect, Option } from "effect";
import type { ReactNode } from "react";
import { hostOrigin } from "@shivaedev/client/hostOrigin.ts";
import { Account } from "@shivaedev/identity/generated/Account.ts";
import { DeleteSheet } from "#client/account/DeleteSheet.tsx";
import { OpeningRow } from "#client/account/OpeningRow.tsx";
import { Row, RowGroup, Rows } from "#client/account/Rows.tsx";
import { sheetNames } from "#client/account/sheetNames.ts";
import { useAction, useQuery } from "#client/resultState.ts";
import { useClient } from "#client/useClient.ts";

export function DataPanel({ children }: { readonly children: ReactNode }) {
	const { data } = useQuery(useClient(Account).profile.query());
	if (Option.isNone(data) || data.value.isGuest) {
		return null;
	}
	return (
		<Rows title="Your data">
			<RowGroup>
				<Download />
				<OpeningRow
					label="Delete account"
					name={sheetNames.deleteAccount}
					sheet={(onClose) => (
						<DeleteSheet onClose={onClose} profile={data.value}>
							{children}
						</DeleteSheet>
					)}
				/>
			</RowGroup>
		</Rows>
	);
}

// The host answers the address with a file, so the page stays. The file is as large as what the person saved, and only the browser can
// write it to the disk while it arrives.
function Download() {
	const { copyLink } = useClient(Account);
	const download = useAction({
		...copyLink,
		run: () => Effect.map(copyLink.run(), (path) => window.location.assign(new URL(path, hostOrigin()).href)),
	});
	return (
		<Row
			busy={download.pending}
			detail={download.pending ? "Gathering your data…" : "Everything that goes with your account, as one file"}
			label="Download my data"
			onPress={() => download.dispatch()}
		/>
	);
}
