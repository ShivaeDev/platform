import { type AnyRouter, useRouter } from "@tanstack/react-router";
import { Option } from "effect";
import { installedPage } from "#client/hostOrigin.ts";
import type { SessionAuth } from "#client/module.ts";
import { useAction, useQuery } from "#client/resultState.ts";
import { lastSignIn } from "#client/signIn/lastSignIn.ts";
import { ProviderMark } from "#client/signIn/ProviderMark.tsx";
import { ProviderRefusal } from "#client/signIn/ProviderRefusal.tsx";
import { pageForRefusal } from "#client/signIn/pageForRefusal.ts";
import { useAuth } from "#client/useAuth.ts";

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
				<ProviderButton key={provider.id} provider={provider} {...props} />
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

interface ProviderButtonProps extends Omit<OfferedProps, "offers"> {
	readonly provider: { readonly id: string; readonly name: string };
}

function ProviderButton({ provider: { id, name }, returnTo, start }: ProviderButtonProps) {
	const { href } = useRouter<AnyRouter>().state.location;
	const { dispatch, pending } = useAction(start);
	return (
		<button
			className="border-input bg-background flex min-h-11 w-full cursor-pointer items-center justify-center gap-3 rounded-md border px-4 font-medium disabled:cursor-default disabled:opacity-50"
			disabled={pending}
			onClick={() => dispatch({ "callbackURL": returnTo, "errorCallbackURL": pageForRefusal(href), provider: id })}
			type="button"
		>
			<ProviderMark provider={id} />
			<span>Continue with {name}</span>
			<LastUsed provider={id} />
		</button>
	);
}

function LastUsed({ provider }: { readonly provider: string }) {
	if (lastSignIn() !== provider) {
		return null;
	}
	return <span className="bg-muted text-muted-foreground rounded-full px-2 py-0.5 text-xs">Last used</span>;
}
