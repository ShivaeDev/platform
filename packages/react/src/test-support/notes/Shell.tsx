import { Link, useLocation, useRouter, useRouterState } from "@tanstack/react-router";
import { type ReactNode, Suspense } from "react";
import { can } from "@shivaedev/client/can.ts";
import type { ModuleParts } from "#client/module.ts";
import { type AppParts, breaks } from "#test/notes/appParts.ts";
import { Connection } from "#test/notes/Connection.tsx";
import { NoteCount } from "#test/notes/Count.tsx";
import { ReadEverything } from "#test/notes/ReadEverything.ts";
import { SignOut } from "#test/notes/SignOut.tsx";
import { ThemePicker } from "#test/notes/ThemePicker.tsx";

interface ShellProps {
	readonly children: ReactNode;
	readonly parts: AppParts;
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

function Menu({ parts }: Omit<ShellProps, "children">) {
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
			<SignOut />
			<Connection />
			<Theme parts={parts} />
			<output aria-label="Opening">{opening ? "Opening…" : ""}</output>
		</nav>
	);
}

function LoadingBar() {
	const opening = useRouterState({ select: ({ isLoading }) => isLoading });
	if (!opening) {
		return null;
	}
	return <hr />;
}

function Pages({ children, parts: { own } }: ShellProps) {
	if (!own.has("pages in a box")) {
		return children;
	}
	return (
		<>
			<LoadingBar />
			<div data-pages style={{ overflowY: "auto" }}>
				{children}
			</div>
		</>
	);
}

export function Shell({ children, parts }: ShellProps) {
	return (
		<>
			<header />
			<Menu parts={parts} />
			<Pages parts={parts}>{children}</Pages>
		</>
	);
}
