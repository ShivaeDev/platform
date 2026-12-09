import type { RouterHistory } from "@tanstack/react-router";
import { Clock, Effect, Layer } from "effect";
import * as Atom from "effect/reactivity/Atom";
import type { ReactElement } from "react";
import { appResume, ResumeSource } from "@shivaedev/contract/resume.ts";
import type { ClientApp } from "#client/app.ts";
import { authSession } from "#client/authSession.ts";
import type { SessionUser } from "#client/module.ts";
import type { SessionRouting } from "#client/sessionRouter.ts";
import { CheckedHost, Host } from "#test/session-app/Host.tsx";
import { ManageAccess, ReadReports } from "#test/session-app/modules.tsx";

export const VIEWERS = {
	alice: { user: { id: "alice", permissions: [] } },
	"alice, who may read reports": { user: { id: "alice", permissions: [ReadReports] } },
	"bob, who may manage access": { user: { id: "bob", permissions: [ManageAccess] } },
} satisfies Record<string, SessionUser>;

export type Viewer = keyof typeof VIEWERS;

export const CHECKS = {
	"only when the story answers": ", and each session check stays in flight until the story answers it",
	"signed out": ", and every session check answers signed out",
};

interface OwnerState {
	check?: () => void;
	readonly checkAnswers: (() => void)[];
	checks: number;
	readonly clock: Clock.Clock;
	readonly nativeResumes: Set<() => void>;
	readonly signedOut: boolean;
}

interface Owner {
	readonly checkAnswers?: keyof typeof CHECKS | undefined;
	readonly checkedBy?: "the package's session check" | undefined;
}

interface AppProps {
	readonly app: ClientApp;
	readonly deleteAccount: Effect.Effect<void, string>;
	readonly history: RouterHistory | undefined;
	readonly home: boolean;
	readonly routing: SessionRouting;
	readonly signOut: Atom.AtomResultFn<void, void>;
}

function heldAnswers(state: OwnerState) {
	return (give: () => void) => {
		state.checkAnswers.push(give);
	};
}

// The app provides one resume source to its runtimes, as a native shell does, and the story brings the app back through it.
function resumingRuntime(state: OwnerState) {
	const resume = appResume({
		native: (listener) => {
			state.nativeResumes.add(listener);
			return () => state.nativeResumes.delete(listener);
		},
		window,
	});
	return Atom.runtime(Layer.mergeAll(Layer.succeed(Clock.Clock, state.clock), Layer.succeed(ResumeSource, resume)));
}

// The app's auth owner: the story's own, which answers each check as the story says, or the package's session check.
export function authOwner(state: OwnerState, viewer: Viewer | undefined, owner: Owner, props: AppProps): ReactElement {
	if (owner.checkedBy !== undefined) {
		const read = Effect.sync(() => (state.signedOut || viewer === undefined ? null : VIEWERS[viewer]));
		return <CheckedHost {...props} auth={authSession(read, { runtime: resumingRuntime(state) })} />;
	}
	return (
		<Host
			{...props}
			answer={() => (state.signedOut || owner.checkAnswers === "signed out" ? null : VIEWERS.alice)}
			answers={owner.checkAnswers === "only when the story answers" ? heldAnswers(state) : undefined}
			checks={(check) => {
				state.check = check;
			}}
			countCheck={() => {
				state.checks += 1;
			}}
			initial={viewer === undefined ? null : VIEWERS[viewer]}
		/>
	);
}
