import { Option } from "effect";
import { installedPage } from "@shivaedev/client/hostOrigin.ts";
import { lastSignIn } from "@shivaedev/client/ways/lastSignIn.ts";
import type { SessionAuth } from "#client/module.ts";
import { useQuery } from "#client/resultState.ts";
import { useAuth } from "#client/useAuth.ts";
import { ProviderButton } from "#client/ways/ProviderButton.tsx";
import { ProviderRefusal } from "#client/ways/ProviderRefusal.tsx";

interface PanelProps {
	readonly returnTo: string;
}

interface OfferedProps extends PanelProps {
	readonly offers: NonNullable<SessionAuth["signInOffers"]>;
	readonly start: NonNullable<SessionAuth["signInWith"]>;
}

// An installed app opens a provider's page in a browser that cannot hand the session back, so it does not offer one.
export function SignInPanel({ returnTo }: PanelProps) {
	const { signInOffers, signInWith }: SessionAuth = useAuth();
	if (signInOffers === undefined || signInWith === undefined || installedPage()) {
		return null;
	}
	return <Offered offers={signInOffers} returnTo={returnTo} start={signInWith} />;
}

function Offered({ offers, ...props }: OfferedProps) {
	const { data } = useQuery(offers);
	const providers = Option.match(data, { onNone: () => [], onSome: (offered) => offered.providers });
	if (providers.length === 0) {
		return null;
	}
	return (
		<div className="grid gap-3">
			<ProviderRefusal />
			<LastPassword />
			{providers.map((provider) => (
				<ProviderButton key={provider.id} label={`Continue with ${provider.name}`} provider={provider.id} {...props}>
					<LastUsed provider={provider.id} />
				</ProviderButton>
			))}
		</div>
	);
}

function LastPassword() {
	if (lastSignIn() !== "email") {
		return null;
	}
	return <p className="text-muted-foreground text-sm">Last time you signed in with your password.</p>;
}

function LastUsed({ provider }: { readonly provider: string }) {
	if (lastSignIn() !== provider) {
		return null;
	}
	return <span className="bg-muted text-muted-foreground rounded-full px-2 py-0.5 text-xs">Last used</span>;
}
