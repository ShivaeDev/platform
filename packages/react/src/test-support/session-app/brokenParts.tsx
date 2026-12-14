import { Link, useRouter, useRouterState } from "@tanstack/react-router";
import { type ReactElement, type ReactNode, Suspense, useContext } from "react";
import type { ModuleParts } from "#client/module.ts";
import { NoticeHost } from "#client/notices.ts";
import { PageFaultContext } from "#test/session-app/PageFaultContext.ts";
import { Shell } from "#test/session-app/screens.tsx";

interface PartProps {
	readonly children: ReactNode;
}

function useFault(part: string): void {
	if (useContext(PageFaultContext).broken) {
		throw new Error(`Broken ${part}`);
	}
}

export function BrokenShell({ children }: PartProps): ReactElement {
	useFault("shell");
	return <Shell>{children}</Shell>;
}

export function BrokenNotices({ children }: PartProps): ReactElement {
	useFault("notices");
	return <NoticeHost>{children}</NoticeHost>;
}

export function ShellBrokenOnNotes({ children }: PartProps): ReactElement {
	const path = useRouterState({ select: (state) => state.location.pathname });
	if (path === "/notes") {
		throw new Error("Broken shell");
	}
	return (
		<Shell>
			<Link to="/notes">Notes</Link>
			{children}
		</Shell>
	);
}

export function MenuShell({ children }: PartProps): ReactElement {
	const modules: readonly ModuleParts[] = useRouter().options.context?.modules ?? [];
	return (
		<Shell>
			<Suspense>{modules.map((module) => module.menu)}</Suspense>
			{children}
		</Shell>
	);
}

export function WordingNotices({ children }: PartProps): ReactElement {
	return <NoticeHost failure={() => ({ message: "The app's own words." })}>{children}</NoticeHost>;
}

export function BrokenLoadFailure(): ReactElement {
	throw new Error("Broken failure screen");
}
