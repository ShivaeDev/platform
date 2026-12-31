import { type AnyRouter, useRouter } from "@tanstack/react-router";
import { Option } from "effect";
import { installedPage } from "@shivaedev/client/hostOrigin.ts";
import type { Profile } from "#client/account/ProfileRows.tsx";
import type { SessionAuth } from "#client/module.ts";
import { useQuery } from "#client/resultState.ts";
import { useAuth } from "#client/useAuth.ts";
import { ProviderButton } from "#client/ways/ProviderButton.tsx";

interface SignInAgainProps {
	readonly profile: Profile;
	readonly sheet: string;
}

// Somebody without a password shows with a new sign-in that it is still them, and comes back to the sheet they left.
export function SignInAgain(props: SignInAgainProps) {
	const { signInOffers, signInWith }: SessionAuth = useAuth();
	if (signInOffers === undefined || signInWith === undefined || installedPage()) {
		return <ByThemselves />;
	}
	return <Offered {...props} offers={signInOffers} start={signInWith} />;
}

interface OfferedProps extends SignInAgainProps {
	readonly offers: NonNullable<SessionAuth["signInOffers"]>;
	readonly start: NonNullable<SessionAuth["signInWith"]>;
}

function Offered({ offers, profile, sheet, start }: OfferedProps) {
	const { pathname } = useRouter<AnyRouter>().state.location;
	const { data } = useQuery(offers);
	if (Option.isNone(data)) {
		return null;
	}
	const theirs = data.value.providers.filter(({ id }) => profile.signIns.some((way) => way.provider === id));
	if (theirs.length === 0) {
		return <ByThemselves />;
	}
	const returnTo = new URL(`${pathname}#${sheet}`, window.location.origin).href;
	return (
		<div className="grid gap-3">
			<p className="text-sm">First show that it is you.</p>
			{theirs.map(({ id, name }) => (
				<ProviderButton key={id} label={`Sign in with ${name} again`} provider={id} returnTo={returnTo} start={start} />
			))}
		</div>
	);
}

function ByThemselves() {
	return <p className="text-sm">First show that it is you: sign out, sign in again and come back here.</p>;
}
