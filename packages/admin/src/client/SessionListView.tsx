import type { SignedInSession } from "@shivaedev/identity/signedInSessions.ts";
import { Timestamp } from "#client/Timestamp.tsx";

interface SessionControls {
	readonly currentSessionId: string | undefined;
	readonly pending: boolean;
	readonly select: (session: typeof SignedInSession.Type) => void;
}

export function SessionListView({ sessions, ...controls }: SessionControls & { readonly sessions: readonly (typeof SignedInSession.Type)[] }) {
	if (sessions.length === 0) {
		return <p>No signed-in sessions.</p>;
	}
	return (
		<ul aria-label="Sessions" className="grid min-w-0 gap-4">
			{sessions.map((session) => (
				<SessionRow {...controls} key={session.id} session={session} />
			))}
		</ul>
	);
}

function SessionRow({ session, currentSessionId, pending, select }: SessionControls & { readonly session: typeof SignedInSession.Type }) {
	return (
		<li className="min-w-0 space-y-3 rounded-md border p-4 wrap-anywhere">
			<div className="flex flex-wrap items-start justify-between gap-3">
				<div className="min-w-0">
					<p className="font-medium">{session.user.name}</p>
					<p>{session.user.email}</p>
					<CurrentSession currentSessionId={currentSessionId} session={session} />
				</div>
				<button
					aria-label={`Revoke session for ${session.user.email}`}
					className="rounded-md border px-3 py-2 disabled:opacity-50"
					disabled={pending}
					onClick={() => select(session)}
					type="button"
				>
					Revoke session
				</button>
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
	return <p className="font-medium">Your current session</p>;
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
