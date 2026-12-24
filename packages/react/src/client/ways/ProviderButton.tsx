import { type AnyRouter, useRouter } from "@tanstack/react-router";
import type { SessionAuth } from "#client/module.ts";
import { useAction } from "#client/resultState.ts";
import { lastSignIn } from "#client/ways/lastSignIn.ts";
import { ProviderMark } from "#client/ways/ProviderMark.tsx";
import { pageForRefusal } from "#client/ways/pageForRefusal.ts";

interface ProviderButtonProps {
	readonly label: string;
	readonly provider: string;
	readonly returnTo: string;
	readonly start: NonNullable<SessionAuth["signInWith"]>;
}

export function ProviderButton({ label, provider, returnTo, start }: ProviderButtonProps) {
	const { href } = useRouter<AnyRouter>().state.location;
	const { dispatch, pending } = useAction(start);
	return (
		<button
			className="border-input bg-background flex min-h-11 w-full cursor-pointer items-center justify-center gap-3 rounded-md border px-4 font-medium disabled:cursor-default disabled:opacity-50"
			disabled={pending}
			onClick={() => dispatch({ "callbackURL": returnTo, "errorCallbackURL": pageForRefusal(href), provider })}
			type="button"
		>
			<ProviderMark provider={provider} />
			<span>{label}</span>
			<LastUsed provider={provider} />
		</button>
	);
}

function LastUsed({ provider }: { readonly provider: string }) {
	if (lastSignIn() !== provider) {
		return null;
	}
	return <span className="bg-muted text-muted-foreground rounded-full px-2 py-0.5 text-xs">Last used</span>;
}
