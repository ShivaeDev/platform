import type { RouterHistory } from "@tanstack/react-router";
import { Option } from "effect";
import { type ReactNode, useState } from "react";
import { useBrowserErrors } from "#client/adapters/useBrowserErrors.ts";
import type { ClientApp } from "#client/app.ts";
import type { SessionRuntime } from "#client/authSession.ts";
import { NoticeHost } from "#client/notices.ts";
import type { FailureLayout } from "#client/QueryView.ts";
import { useQuery } from "#client/resultState.ts";
import { SessionApp } from "#client/SessionApp.ts";
import type { UnexpectedFailure } from "#client/unexpectedFailure.ts";
import { type AppParts, breaks } from "#test/notes/appParts.ts";
import type { BrowserAuth } from "#test/notes/browserAuth.ts";
import { FailureScreen } from "#test/notes/FailureScreen.tsx";
import { NoticeCard } from "#test/notes/NoticeCard.tsx";
import { Shell } from "#test/notes/Shell.tsx";

function NotFound() {
	return <h1>There is no page here</h1>;
}

function failureWords({ kind, message }: UnexpectedFailure) {
	return { message: kind === "unexpected" ? `${message} Your notes are safe.` : message };
}

interface NoticesProps {
	readonly children: ReactNode;
	readonly parts: AppParts;
	readonly runtime: SessionRuntime;
}

function Notices({ children, parts, runtime }: NoticesProps) {
	breaks(parts, "notice host");
	return (
		<NoticeHost failure={failureWords} render={NoticeCard} runtime={runtime}>
			{children}
		</NoticeHost>
	);
}

function ShellNotices({ children, parts, runtime }: NoticesProps) {
	if (!parts.own.has("notice host in the shell")) {
		return children;
	}
	return (
		<Notices parts={parts} runtime={runtime}>
			{children}
		</Notices>
	);
}

function routing({ signOut }: BrowserAuth, parts: AppParts, runtime: SessionRuntime) {
	return {
		loadFailure: parts.own.has("failure screen") ? (layout: FailureLayout) => <FailureScreen {...layout} parts={parts} /> : undefined,
		notFound: NotFound,
		notices: ({ children }: { readonly children: ReactNode }) => (
			<Notices parts={parts} runtime={runtime}>
				{children}
			</Notices>
		),
		shell: ({ children }: { readonly children: ReactNode }) => (
			<ShellNotices parts={parts} runtime={runtime}>
				<Shell parts={parts} signOut={signOut}>
					{children}
				</Shell>
			</ShellNotices>
		),
	};
}

interface AppProps {
	readonly app: ClientApp;
	readonly auth: BrowserAuth;
	readonly history: RouterHistory;
	readonly parts: AppParts;
	readonly runtime: SessionRuntime;
}

export function App({ app, auth, history, parts, runtime }: AppProps) {
	useBrowserErrors();
	const [routes] = useState(() => routing(auth, parts, runtime));
	const session = useQuery(auth.session.atom);
	return (
		<SessionApp
			{...routes}
			app={app}
			auth={auth}
			checking={<p role="status">Checking your session…</p>}
			history={history}
			recheck={auth.session.refresh}
			session={Option.getOrUndefined(session.data)}
		/>
	);
}
