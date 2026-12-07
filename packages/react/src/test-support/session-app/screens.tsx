import { Link } from "@tanstack/react-router";
import { Option } from "effect";
import type * as Atom from "effect/reactivity/Atom";
import type { ReactElement, ReactNode } from "react";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { useLeaveSession, useSignOut } from "#client/adapters/useSignOut.ts";
import { useQuery } from "#client/resultState.ts";
import { useSessionRecheck } from "#client/sessionBoundary.ts";
import type { Diary } from "#test/session-app/backend.ts";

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

// The auth owner has already deleted the account, so leaving the session asks for the check that finds it gone.
export function DeleteAccountButton(): ReactElement {
	const leave = useLeaveSession();
	const recheck = useSessionRecheck();
	function handleDelete() {
		leave();
		recheck();
	}
	return (
		<button onClick={handleDelete} type="button">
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

export function Shell({ children }: { readonly children: ReactNode }): ReactElement {
	return <div data-shell="">{children}</div>;
}

export function NotFound(): ReactElement {
	return <h1>Page not found</h1>;
}
