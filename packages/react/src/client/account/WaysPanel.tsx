import { Option } from "effect";
import { type ReactNode, useState } from "react";
import { AddWaySheet } from "#client/account/AddWaySheet.tsx";
import { PasswordSheet } from "#client/account/PasswordSheet.tsx";
import type { Profile } from "#client/account/ProfileRows.tsx";
import { RemoveWaySheet } from "#client/account/RemoveWaySheet.tsx";
import { Row, RowGroup, Rows } from "#client/account/Rows.tsx";
import { SetPasswordSheet } from "#client/account/SetPasswordSheet.tsx";
import { installedPage } from "#client/hostOrigin.ts";
import type { SessionAuth } from "#client/module.ts";
import { useQuery } from "#client/resultState.ts";
import { ProviderRefusal } from "#client/signIn/ProviderRefusal.tsx";
import { useAuth } from "#client/useAuth.ts";

interface WaysProps {
	readonly profile: Profile;
}

type Offers = NonNullable<SessionAuth["signInOffers"]>;

export function WaysPanel({ profile }: { readonly profile: Option.Option<Profile> }) {
	if (Option.isNone(profile) || profile.value.guest) {
		return null;
	}
	return (
		<Rows title="Ways to sign in">
			<ProviderRefusal />
			<RowGroup>
				<PasswordRow profile={profile.value} />
				{profile.value.signIns.map((way) => (
					<WayRow key={way.id} profile={profile.value} way={way} />
				))}
				<AddRows profile={profile.value} />
			</RowGroup>
		</Rows>
	);
}

interface OpeningRowProps {
	readonly detail?: string | undefined;
	readonly label: string;
	readonly sheet: (onClose: () => void) => ReactNode;
}

function OpeningRow({ detail, label, sheet }: OpeningRowProps) {
	const [open, setOpen] = useState(false);
	return (
		<>
			<Row detail={detail} label={label} onPress={() => setOpen(true)} />
			<Shown open={open}>{() => sheet(() => setOpen(false))}</Shown>
		</>
	);
}

function Shown({ children, open }: { readonly children: () => ReactNode; readonly open: boolean }) {
	if (!open) {
		return null;
	}
	return children();
}

function PasswordRow({ profile }: WaysProps) {
	const { changePassword, signInOffers }: SessionAuth = useAuth();
	if (profile.hasPassword) {
		return <ChangePassword change={changePassword} />;
	}
	if (signInOffers === undefined) {
		return null;
	}
	return <SetPassword offers={signInOffers} profile={profile} />;
}

function ChangePassword({ change }: { readonly change: SessionAuth["changePassword"] }) {
	if (change === undefined) {
		return null;
	}
	return <OpeningRow label="Password" sheet={(onClose) => <PasswordSheet change={change} onClose={onClose} />} />;
}

function SetPassword({ offers, profile: { email } }: WaysProps & { readonly offers: Offers }) {
	const { requestPasswordReset }: SessionAuth = useAuth();
	const { data } = useQuery(offers);
	if (requestPasswordReset === undefined || !Option.exists(data, ({ password }) => password)) {
		return null;
	}
	return (
		<OpeningRow
			detail="Not set"
			label="Password"
			sheet={(onClose) => <SetPasswordSheet email={email} onClose={onClose} request={requestPasswordReset} />}
		/>
	);
}

function WayRow({ profile, way }: WaysProps & { readonly way: Profile["signIns"][number] }) {
	const last = !profile.hasPassword && profile.signIns.length === 1;
	return (
		<OpeningRow detail={way.email ?? undefined} label={way.name} sheet={(onClose) => <RemoveWaySheet last={last} onClose={onClose} way={way} />} />
	);
}

// The server lets only a confirmed address add a way, and an installed app cannot open the provider's page yet.
function AddRows({ profile }: WaysProps) {
	const { addSignIn, signInOffers }: SessionAuth = useAuth();
	if (addSignIn === undefined || signInOffers === undefined || !profile.emailVerified || installedPage()) {
		return null;
	}
	return <Addable add={addSignIn} offers={signInOffers} profile={profile} />;
}

interface AddableProps extends WaysProps {
	readonly add: NonNullable<SessionAuth["addSignIn"]>;
	readonly offers: Offers;
}

function Addable({ add, offers, profile: { hasPassword, signIns } }: AddableProps) {
	const { data } = useQuery(offers);
	return Option.match(data, { onNone: () => [], onSome: ({ providers }) => providers }).map((provider) => {
		const label = signIns.some((way) => way.provider === provider.id) ? `Add another ${provider.name} account` : `Add ${provider.name}`;
		return (
			<OpeningRow
				key={provider.id}
				label={label}
				sheet={(onClose) => <AddWaySheet add={add} hasPassword={hasPassword} label={label} onClose={onClose} provider={provider} />}
			/>
		);
	});
}
