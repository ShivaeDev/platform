import type { RouterHistory } from "@tanstack/react-router";
import { type Layer, Option } from "effect";
import { type ReactNode, useState } from "react";
import type { QueryStorageProvider } from "@shivaedev/contract/QueryStorage.ts";
import { useBrowserErrors } from "#client/adapters/useBrowserErrors.ts";
import type { AppConnection, ClientApp } from "#client/app.ts";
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
import { Splash } from "#test/notes/Splash.tsx";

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

function Opening({ children, connection, parts }: Pick<NoticesProps, "children" | "parts"> & Pick<AppProps, "connection">) {
	if (!parts.own.has("splash screen")) {
		return children;
	}
	return <Splash connection={connection()}>{children}</Splash>;
}

function routing({ auth: { signOut }, connection, parts, runtime }: AppProps) {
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
				<Opening connection={connection} parts={parts}>
					<Shell parts={parts} signOut={signOut}>
						{children}
					</Shell>
				</Opening>
			</ShellNotices>
		),
	};
}

interface AppProps {
	readonly app: ClientApp;
	readonly auth: BrowserAuth;
	readonly connection: () => AppConnection;
	readonly history: RouterHistory;
	readonly parts: AppParts;
	readonly persist: Layer.Layer<QueryStorageProvider> | undefined;
	readonly runtime: SessionRuntime;
}

export function App(props: AppProps) {
	const { app, auth, history, persist } = props;
	useBrowserErrors();
	const [routes] = useState(() => routing(props));
	const session = useQuery(auth.session.atom);
	return (
		<SessionApp
			{...routes}
			app={app}
			auth={auth}
			checking={<p role="status">Checking your session…</p>}
			history={history}
			persist={persist}
			recheck={auth.session.refresh}
			session={Option.getOrUndefined(session.data)}
		/>
	);
}
