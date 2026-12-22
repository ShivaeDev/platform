import type { ReactNode } from "react";
import type { AppConnection } from "#client/app.ts";
import type { SessionRuntime } from "#client/authSession.ts";
import type { FailureLayout } from "#client/QueryView.ts";
import type { AppParts } from "#test/notes/appParts.ts";
import type { BrowserAuth } from "#test/notes/browserAuth.ts";
import { FailureScreen } from "#test/notes/FailureScreen.tsx";
import { NotFound } from "#test/notes/NotFound.tsx";
import { Notices, ShellNotices } from "#test/notes/Notices.tsx";
import { Opening } from "#test/notes/Opening.tsx";
import { Shell } from "#test/notes/Shell.tsx";

interface RoutingProps {
	readonly auth: Pick<BrowserAuth, "signOut">;
	readonly connection: () => AppConnection;
	readonly parts: AppParts;
	readonly runtime: SessionRuntime;
}

export function routing({ auth: { signOut }, connection, parts, runtime }: RoutingProps) {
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
