import { Effect, Option } from "effect";
import type { ReactNode } from "react";
import { Account } from "@shivaedev/identity/generated/Account.ts";
import { DeleteSheet } from "#client/account/DeleteSheet.tsx";
import type { Profile } from "#client/account/ProfileRows.tsx";
import { Row, RowGroup, Rows } from "#client/account/Rows.tsx";
import { sheetNames } from "#client/account/sheetNames.ts";
import { useSheet } from "#client/account/useSheet.ts";
import { hostOrigin } from "#client/hostOrigin.ts";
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
				<Deletion profile={data.value}>{children}</Deletion>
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
			detail={download.pending ? "Gathering your data…" : "Everything that is yours, as one file"}
			label="Download my data"
			onPress={() => download.dispatch(undefined)}
		/>
	);
}

function Deletion({ children, profile }: { readonly children: ReactNode; readonly profile: Profile }) {
	const [open, setOpen] = useSheet(sheetNames.deleteAccount);
	return (
		<>
			<Row label="Delete account" onPress={() => setOpen(true)} />
			<Asked onClose={() => setOpen(false)} open={open} profile={profile}>
				{children}
			</Asked>
		</>
	);
}

interface AskedProps {
	readonly children: ReactNode;
	readonly onClose: () => void;
	readonly open: boolean;
	readonly profile: Profile;
}

function Asked({ open, ...props }: AskedProps) {
	if (!open) {
		return null;
	}
	return <DeleteSheet {...props} />;
}
