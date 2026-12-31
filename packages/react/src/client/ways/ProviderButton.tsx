import { type AnyRouter, useRouter } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { pageForRefusal } from "@shivaedev/client/ways/pageForRefusal.ts";
import type { SessionAuth } from "#client/module.ts";
import { useAction } from "#client/resultState.ts";
import { ProviderMark } from "#client/ways/ProviderMark.tsx";

interface ProviderButtonProps {
	readonly children?: ReactNode;
	readonly label: string;
	readonly provider: string;
	readonly returnTo: string;
	readonly start: NonNullable<SessionAuth["signInWith"]>;
}

export function ProviderButton({ children, label, provider, returnTo, start }: ProviderButtonProps) {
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
			{children}
		</button>
	);
}
