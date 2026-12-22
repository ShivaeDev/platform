import { Link, useLocation, useRouter } from "@tanstack/react-router";
import { type ReactNode, Suspense } from "react";
import { useSignOut } from "#client/adapters/useSignOut.ts";
import type { ModuleParts } from "#client/module.ts";
import { type AppParts, breaks } from "#test/notes/appParts.ts";
import type { BrowserAuth } from "#test/notes/browserAuth.ts";

function SignOut({ action }: { readonly action: BrowserAuth["signOut"] }) {
	const signOut = useSignOut(action);
	return (
		<button onClick={() => signOut.dispatch()} type="button">
			Sign out
		</button>
	);
}

interface ShellProps {
	readonly children: ReactNode;
	readonly parts: AppParts;
	readonly signOut: BrowserAuth["signOut"];
}

function Menu({ parts, signOut }: Omit<ShellProps, "children">) {
	const { pathname } = useLocation();
	breaks(parts, "menu");
	const { modules, session } = useRouter().options.context;
	const extras: readonly ModuleParts[] = modules;
	if (session() === null) {
		return null;
	}
	return (
		<nav aria-label="Account" data-page={pathname}>
			<Link to="/">All notes</Link>
			<Link to="/notebooks">Notebooks</Link>
			<Suspense>{extras.map(({ menu }) => menu)}</Suspense>
			<SignOut action={signOut} />
		</nav>
	);
}

export function Shell({ children, parts, signOut }: ShellProps) {
	return (
		<>
			<Menu parts={parts} signOut={signOut} />
			{children}
		</>
	);
}
