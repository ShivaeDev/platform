import { Effect, Option } from "effect";
import { type ReactNode, useState } from "react";
import { Account } from "@shivaedev/identity/generated/Account.ts";
import { DeleteSheet } from "#client/account/DeleteSheet.tsx";
import { Row, RowGroup, Rows } from "#client/account/Rows.tsx";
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
				<Deletion hasPassword={data.value.hasPassword}>{children}</Deletion>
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

// The password proves that the person means it, so without one there is no deletion here.
function Deletion({ children, hasPassword }: { readonly children: ReactNode; readonly hasPassword: boolean }) {
	const [open, setOpen] = useState(false);
	if (!hasPassword) {
		return null;
	}
	return (
		<>
			<Row label="Delete account" onPress={() => setOpen(true)} />
			<Asked onClose={() => setOpen(false)} open={open}>
				{children}
			</Asked>
		</>
	);
}

function Asked({ children, onClose, open }: { readonly children: ReactNode; readonly onClose: () => void; readonly open: boolean }) {
	if (!open) {
		return null;
	}
	return <DeleteSheet onClose={onClose}>{children}</DeleteSheet>;
}
