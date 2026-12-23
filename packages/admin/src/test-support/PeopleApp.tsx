import type { RouterHistory } from "@tanstack/react-router";
import type * as Atom from "effect/reactivity/Atom";
import type { ClientApp } from "@shivaedev/react/client/app.ts";
import { NoticeHost } from "@shivaedev/react/client/notices.ts";
import { SessionApp, type SessionAppProps } from "@shivaedev/react/client/SessionApp.ts";
import { NotFound } from "#test/NotFound.tsx";

export function PeopleApp({
	app,
	history,
	session,
	signOut,
}: {
	readonly app: ClientApp;
	readonly history: RouterHistory;
	readonly session: SessionAppProps["session"];
	readonly signOut: Atom.AtomResultFn<void, void>;
}) {
	return <SessionApp app={app} auth={{ signOut }} history={history} notFound={NotFound} notices={NoticeHost} session={session} />;
}
