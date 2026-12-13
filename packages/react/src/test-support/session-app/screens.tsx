import { useAtomSet, useAtomSuspense } from "@effect/atom-react";
import { CatchBoundary, type ErrorComponentProps, Link, notFound, useRouter } from "@tanstack/react-router";
import { Effect, Option, Predicate } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { type ReactElement, type ReactNode, useContext, useMemo, useReducer, useState } from "react";
import type { ContractClient, ContractsClient } from "@shivaedev/contract/makeClient.ts";
import { Forbidden } from "@shivaedev/errors/taxonomy.ts";
import { useLeaveSession, useSignOut } from "#client/adapters/useSignOut.ts";
import { type Notice, NoticeHost } from "#client/notices.ts";
import { useQuery } from "#client/resultState.ts";
import { useSessionRecheck } from "#client/sessionBoundary.ts";
import { useShellQuery } from "#client/shellQuery.ts";
import { useNow } from "#client/useNow.ts";
import { AccountDeletionRequestContext } from "#test/session-app/AccountDeletionRequestContext.ts";
import type { Almanac, Diary } from "#test/session-app/backend.ts";
import { PageFaultContext } from "#test/session-app/PageFaultContext.ts";

export function SignIn({ title = "Sign in" }: { readonly title?: string }): ReactElement {
	const recheck = useSessionRecheck();
	function handleSignIn() {
		recheck();
	}
	return (
		<main>
			<h1>{title}</h1>
			<button onClick={handleSignIn} type="button">
				Sign in
			</button>
		</main>
	);
}

export function SignOutButton({ signOut }: { readonly signOut: Atom.AtomResultFn<void, void> }): ReactElement {
	const signOutState = useSignOut(signOut);
	return (
		<button onClick={signOutState.dispatch} type="button">
			Sign out
		</button>
	);
}

export function DeleteAccountButton(): ReactElement {
	const leaving = useLeaveSession();
	const recheck = useSessionRecheck();
	const request = useContext(AccountDeletionRequestContext);
	// The request runs in the signed-in tree's registry, as an app's command does, so the session ending under it interrupts it.
	const deletion = useMemo(
		() => Atom.fn<void>()(() => leaving(request, { notice: { message: "Your account was deleted." } }).pipe(Effect.andThen(Effect.sync(recheck)))),
		[leaving, request, recheck],
	);
	const handleDelete = useAtomSet(deletion);
	return (
		<button onClick={() => handleDelete()} type="button">
			Delete account
		</button>
	);
}

export function Home({ signOut }: { readonly signOut: Atom.AtomResultFn<void, void> }): ReactElement {
	return (
		<main>
			<h1>Home</h1>
			<Link to="/notes">Notes</Link>
			<SignOutButton signOut={signOut} />
		</main>
	);
}

// A marketing page brings its own layout, so a page that shows the app's shell gives itself away.
export function MarketingPage({ title }: { readonly title: string }): ReactElement {
	return (
		<div data-marketing="">
			<h1>{title}</h1>
			<Link to="/about">About</Link>
			<Link to="/notes">Notes</Link>
		</div>
	);
}

export function DiaryView({ diary }: { readonly diary: ContractClient<typeof Diary> }): ReactElement {
	const entries = useQuery(diary.entries.query());
	const shown = Option.isSome(entries.cause) ? "Sign in to read" : Option.getOrElse(entries.data, () => "Loading");
	return (
		<main>
			<h1>Diary</h1>
			<output aria-label="Diary">{shown}</output>
		</main>
	);
}

export function Broken(): ReactElement {
	throw new Error("Broken screen");
}

export function FragilePage(): ReactElement {
	const [, handleRender] = useReducer((count: number) => count + 1, 0);
	if (useContext(PageFaultContext).broken) {
		throw new Error("Broken screen");
	}
	return (
		<main>
			<h1>Fragile page</h1>
			<button onClick={handleRender} type="button">
				Render again
			</button>
		</main>
	);
}

export function OwnErrorScreen({ error, reset: handleReset }: ErrorComponentProps): ReactElement {
	const message = error instanceof Error ? error.message : "Not an error";
	return (
		<main>
			<h1>{message}</h1>
			<button onClick={handleReset} type="button">
				Try again
			</button>
		</main>
	);
}

export function RetryScreen({ retry }: { readonly retry: () => Promise<void> }): ReactElement {
	function handleRetry() {
		void retry();
	}
	return (
		<main>
			<h1>Broken screen</h1>
			<button onClick={handleRetry} type="button">
				Try again
			</button>
		</main>
	);
}

export function ReloadingErrorScreen(): ReactElement {
	const router = useRouter();
	return <RetryScreen retry={() => router.invalidate()} />;
}

export function AlmanacPage({ almanac }: { readonly almanac: ContractClient<typeof Almanac> }): ReactElement {
	const today = useAtomSuspense(almanac.today.query());
	return <h1>{today.value}</h1>;
}

export function MissingPage(): ReactElement {
	throw notFound();
}

const closed = Atom.make(Effect.fail(new Forbidden({ message: "Closed to alice" })));

export function ClosedPage(): ReactElement {
	useQuery(closed);
	return <h1>Closed</h1>;
}

function workspaceName(data: unknown): string {
	return Predicate.hasProperty(data, "name") && Predicate.isString(data.name) ? data.name : "an unnamed workspace";
}

function WorkspaceBar(): ReactElement | null {
	const workspace = useShellQuery();
	const [first] = useState(() => (workspace === undefined ? "no shell data" : workspaceName(workspace.data)));
	if (workspace === undefined) {
		return null;
	}
	return (
		<p data-first-workspace={first} data-workspace="">
			{workspaceName(workspace.data)}
		</p>
	);
}

function renderNotice(notice: Notice): ReactNode {
	return <p data-notice={notice.kind}>{notice.message}</p>;
}

export function Notices({ children }: { readonly children: ReactNode }): ReactElement {
	return <NoticeHost render={renderNotice}>{children}</NoticeHost>;
}

export function Shell({ children }: { readonly children: ReactNode }): ReactElement {
	return (
		<div data-shell="">
			<WorkspaceBar />
			{children}
		</div>
	);
}

function AppCrashed(): ReactElement {
	return <h1>The app crashed</h1>;
}

export function ShellWithBoundary({ children }: { readonly children: ReactNode }): ReactElement {
	return (
		<Shell>
			<nav>
				<Link to="/count">Count</Link>
				<Link to="/fragile">Fragile</Link>
			</nav>
			<CatchBoundary errorComponent={AppCrashed} getResetKey={() => "app"}>
				{children}
			</CatchBoundary>
		</Shell>
	);
}

export function ShellWithNotices({ children }: { readonly children: ReactNode }): ReactElement {
	return (
		<Shell>
			<NoticeHost render={renderNotice}>{children}</NoticeHost>
		</Shell>
	);
}

export function WorkspacePage(): ReactElement {
	const workspace = useShellQuery();
	const [saw] = useState(workspace === undefined ? "no shell data" : workspaceName(workspace.data));
	return (
		<main>
			<h1>Workspace page</h1>
			<p data-page-saw="">{saw}</p>
		</main>
	);
}

export function StartPage(): ReactElement {
	return (
		<main>
			<h1>Start</h1>
			<Link to="/journal">Journal</Link>
			<Link to="/reports">Reports</Link>
			<Link to="/ledger">Ledger</Link>
			<Link to="/vault">Vault</Link>
		</main>
	);
}

export function NotFound(): ReactElement {
	return <h1>Page not found</h1>;
}

export function ClockPage({ runtime }: { readonly runtime: Atom.AtomRuntime<ContractsClient> }): ReactElement {
	const now = useNow(60_000, runtime);
	return (
		<main>
			<h1>Clock</h1>
			<output aria-label="Clock">{new Date(now).toISOString().slice(11, 16)}</output>
		</main>
	);
}
