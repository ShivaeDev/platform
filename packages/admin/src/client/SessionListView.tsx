import type { SignedInSession } from "@shivaedev/identity/signedInSessions.ts";
import { AdminButton } from "#client/AdminButton.tsx";
import { EmptyState } from "#client/EmptyState.tsx";
import { Timestamp } from "#client/Timestamp.tsx";

interface SessionControls {
	readonly currentSessionId: string | undefined;
	readonly pending: boolean;
	readonly select: (session: typeof SignedInSession.Type) => void;
}

export function SessionListView({ sessions, ...controls }: SessionControls & { readonly sessions: readonly (typeof SignedInSession.Type)[] }) {
	if (sessions.length === 0) {
		return <EmptyState title="No signed-in sessions.">Everybody who signs in shows up here.</EmptyState>;
	}
	return (
		<ul aria-label="Sessions" className="bg-card min-w-0 divide-y rounded-lg border">
			{sessions.map((session) => (
				<SessionRow {...controls} key={session.id} session={session} />
			))}
		</ul>
	);
}

function SessionRow({ session, currentSessionId, pending, select }: SessionControls & { readonly session: typeof SignedInSession.Type }) {
	return (
		<li className="min-w-0 space-y-3 p-4 wrap-anywhere">
			<div className="flex flex-wrap items-start justify-between gap-3">
				<div className="min-w-0">
					<p className="font-medium">{session.user.name}</p>
					<p className="text-muted-foreground text-sm">{session.user.email}</p>
					<CurrentSession currentSessionId={currentSessionId} session={session} />
				</div>
				<AdminButton aria-label={`Revoke session for ${session.user.email}`} disabled={pending} onClick={() => select(session)}>
					Revoke session
				</AdminButton>
			</div>
			<SessionTimes session={session} />
		</li>
	);
}

function CurrentSession({
	session,
	currentSessionId,
}: Pick<SessionControls, "currentSessionId"> & { readonly session: typeof SignedInSession.Type }) {
	if (session.id !== currentSessionId) {
		return null;
	}
	return <p className="mt-1 text-sm font-medium">Your current session</p>;
}

function SessionTimes({ session }: { readonly session: typeof SignedInSession.Type }) {
	const times = [
		["Started", session.startedAt],
		["Last activity", session.lastActivityAt],
		["Expires", session.expiresAt],
	] as const;
	return (
		<dl className="grid min-w-0 gap-3 text-sm sm:grid-cols-3">
			{times.map(([label, time]) => (
				<div key={label}>
					<dt className="text-muted-foreground">{label}</dt>
					<dd>
						<Timestamp time={time} />
					</dd>
				</div>
			))}
		</dl>
	);
}
