import type { ReactNode } from "react";
import type { SessionRuntime } from "#client/authSession.ts";
import type { deployUpdate } from "#client/deployUpdate.ts";
import type { FailureLayout } from "#client/QueryView.ts";
import type { AppParts } from "#test/notes/appParts.ts";
import type { BrowserAuth } from "#test/notes/browserAuth.ts";
import { FailureScreen } from "#test/notes/FailureScreen.tsx";
import { ListFailure, ListLoading } from "#test/notes/listLook.tsx";
import { NewVersion } from "#test/notes/NewVersion.tsx";
import { NotFound } from "#test/notes/NotFound.tsx";
import { Notices, ShellNotices } from "#test/notes/Notices.tsx";
import { Opening } from "#test/notes/Opening.tsx";
import { Shell } from "#test/notes/Shell.tsx";

interface RoutingProps {
	readonly auth: Pick<BrowserAuth, "signOut">;
	readonly parts: AppParts;
	readonly runtime: SessionRuntime;
	readonly update: ReturnType<typeof deployUpdate> | undefined;
}

export function routing({ auth: { signOut }, parts, runtime, update }: RoutingProps) {
	return {
		loadFailure: parts.own.has("failure screen") ? (layout: FailureLayout) => <FailureScreen {...layout} parts={parts} /> : undefined,
		notFound: NotFound,
		notices: ({ children }: { readonly children: ReactNode }) => (
			<Notices parts={parts} runtime={runtime}>
				{children}
			</Notices>
		),
		...(parts.own.has("look for its lists") ? { queryFailure: ListFailure, queryLoading: ListLoading } : {}),
		shell: ({ children }: { readonly children: ReactNode }) => (
			<ShellNotices parts={parts} runtime={runtime}>
				<Opening parts={parts}>
					<Shell parts={parts} signOut={signOut}>
						<NewVersion update={update} />
						{children}
					</Shell>
				</Opening>
			</ShellNotices>
		),
	};
}
