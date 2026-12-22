import { Link, useLocation, useRouter, useRouterState } from "@tanstack/react-router";
import { type ReactNode, Suspense } from "react";
import { can } from "#can.ts";
import type { ModuleParts } from "#client/module.ts";
import { type AppParts, breaks } from "#test/notes/appParts.ts";
import type { BrowserAuth } from "#test/notes/browserAuth.ts";
import { Connection } from "#test/notes/Connection.tsx";
import { NoteCount } from "#test/notes/Count.tsx";
import { ReadEverything } from "#test/notes/ReadEverything.ts";
import { SignOut } from "#test/notes/SignOut.tsx";
import { ThemePicker } from "#test/notes/ThemePicker.tsx";

interface ShellProps {
	readonly children: ReactNode;
	readonly parts: AppParts;
	readonly signOut: BrowserAuth["signOut"];
}

function EverythingLink({ allowed }: { readonly allowed: boolean }) {
	if (!allowed) {
		return null;
	}
	return <Link to="/everything">Everybody's notes</Link>;
}

function Theme({ parts: { theme } }: Pick<ShellProps, "parts">) {
	if (theme === undefined) {
		return null;
	}
	return <ThemePicker />;
}

function Menu({ parts, signOut }: Omit<ShellProps, "children">) {
	const { pathname } = useLocation();
	breaks(parts, "menu");
	const opening = useRouterState({ select: ({ isLoading }) => isLoading });
	const { modules, session } = useRouter().options.context;
	const extras: readonly ModuleParts[] = modules;
	const viewer = session();
	if (viewer === null) {
		return null;
	}
	return (
		<nav aria-label="Account" data-page={pathname}>
			<Link to="/">All notes</Link>
			<Link to="/notebooks">Notebooks</Link>
			<Link to="/account">Your account</Link>
			<EverythingLink allowed={can(viewer, ReadEverything)} />
			<Suspense>{extras.map(({ menu }) => menu)}</Suspense>
			<NoteCount />
			<SignOut action={signOut} />
			<Connection />
			<Theme parts={parts} />
			<output aria-label="Opening">{opening ? "Opening…" : ""}</output>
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
