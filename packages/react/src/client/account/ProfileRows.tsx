import { useState } from "react";
import type { identityAccountWire } from "@shivaedev/identity/generated/Account.ts";
import { ConfirmEmail } from "#client/account/ConfirmEmail.tsx";
import { EmailSheet } from "#client/account/EmailSheet.tsx";
import { NameSheet } from "#client/account/NameSheet.tsx";
import { Note, Row, RowGroup } from "#client/account/Rows.tsx";
import { usePagePath } from "#client/account/usePagePath.ts";
import type { SessionAuth } from "#client/module.ts";
import { useAuth } from "#client/useAuth.ts";

export type Profile = (typeof identityAccountWire)["profile"]["success"]["Type"];

type Topic = "email" | "name";

interface SentTo {
	readonly from: string;
	readonly newEmail: string;
	readonly verified: boolean;
}

interface PartProps {
	readonly auth: SessionAuth;
	readonly profile: Profile;
}

// Without a password there is nothing to confirm a new address with.
function commandsFor(auth: SessionAuth, profile: Profile): SessionAuth {
	return profile.hasPassword ? auth : { signOut: auth.signOut, ...(auth.changeName === undefined ? {} : { changeName: auth.changeName }) };
}

export function ProfileRows({ profile }: { readonly profile: Profile }) {
	const auth = commandsFor(useAuth(), profile);
	const [open, setOpen] = useState<Topic>();
	const [sent, setSent] = useState<SentTo>();
	return (
		<>
			<Unconfirmed auth={auth} profile={profile} />
			<RowGroup>
				<TopicRow command={auth.changeName} detail={profile.name} label="Name" onPress={() => setOpen("name")} />
				<TopicRow
					command={auth.changeEmail}
					detail={profile.email}
					label="Email"
					onPress={() => setOpen("email")}
					value={profile.emailVerified ? "Confirmed" : "Not confirmed"}
				/>
			</RowGroup>
			<Sent email={profile.email} sent={sent} />
			<OpenSheet
				auth={auth}
				onClose={() => setOpen(undefined)}
				onSent={(newEmail) => setSent({ from: profile.email, newEmail, verified: profile.emailVerified })}
				open={open}
				profile={profile}
			/>
		</>
	);
}

interface TopicRowProps {
	readonly command: object | undefined;
	readonly detail?: string;
	readonly label: string;
	readonly onPress: () => void;
	readonly value?: string;
}

function TopicRow({ command, ...row }: TopicRowProps) {
	if (command === undefined) {
		return null;
	}
	return <Row {...row} />;
}

function Unconfirmed({ auth, profile }: PartProps) {
	const path = usePagePath();
	if (profile.emailVerified || !profile.hasPassword || auth.sendConfirmation === undefined) {
		return null;
	}
	return (
		<Note>
			<ConfirmEmail email={profile.email} next={path} send={auth.sendConfirmation} />
		</Note>
	);
}

function whereNext({ from, newEmail, verified }: SentTo): string {
	return verified
		? `We sent a link to ${from}. Approve the change there, then confirm ${newEmail} from its inbox.`
		: `We sent a link to ${newEmail}. Your email changes when you open it.`;
}

// Once the address has changed there is nothing left to open.
function Sent({ email, sent }: { readonly email: string; readonly sent: SentTo | undefined }) {
	if (sent?.from !== email) {
		return null;
	}
	return (
		<Note>
			<p role="status">{whereNext(sent)}</p>
		</Note>
	);
}

interface OpenSheetProps extends PartProps {
	readonly onClose: () => void;
	readonly onSent: (newEmail: string) => void;
	readonly open: Topic | undefined;
}

function OpenSheet({ auth, onClose, onSent, open, profile }: OpenSheetProps) {
	if (open === "name" && auth.changeName !== undefined) {
		return <NameSheet change={auth.changeName} name={profile.name} onClose={onClose} />;
	}
	if (open === "email" && auth.changeEmail !== undefined) {
		return <EmailSheet change={auth.changeEmail} email={profile.email} onClose={onClose} onSent={onSent} verified={profile.emailVerified} />;
	}
	return null;
}
