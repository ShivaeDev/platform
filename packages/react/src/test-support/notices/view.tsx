import { RegistryContext } from "@effect/atom-react";
import { Cause, Effect, Option } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import type * as Atom from "effect/reactivity/Atom";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { StrictMode, useContext, useLayoutEffect } from "react";
import { useField } from "@shivaedev/form/react.ts";
import { useCreate } from "#client/create.ts";
import { type Notice, NoticeHost } from "#client/notices.ts";
import { useAction, useQuery } from "#client/resultState.ts";
import { SessionBoundary } from "#client/sessionBoundary.ts";
import type { NoticeClient } from "#test/notices/client.ts";
import { EditorOperations } from "#test/notices/EditorOperations.tsx";

export interface NoticeScreen {
	readonly client: NoticeClient;
	readonly clock?: Atom.AtomRuntime<never> | undefined;
	readonly editor: boolean;
	readonly expiresIn?: number | undefined;
	readonly host: boolean;
	readonly screens: boolean;
	readonly session: string;
	// StrictMode replays effect cleanups as it mounts, so only the teardown the story starts disposes the registry.
	readonly teardown: { disposesRegistry: boolean };
	readonly uninterruptible: boolean;
}
function ActionButton({ action }: Pick<Notice, "action">) {
	if (action === undefined) {
		return null;
	}
	return (
		<button disabled={action.pending} onClick={action.run} type="button">
			{action.label}
		</button>
	);
}
export function NoticeCard(notice: Notice) {
	const action = notice.action;
	const result = action?.result;
	let outcome = "";
	if (result && AsyncResult.isFailure(result)) {
		outcome = Cause.pretty(result.cause);
	} else if (result && AsyncResult.isSuccess(result)) {
		outcome = String(result.value);
	}
	return (
		<article data-notice={notice.message}>
			<p>{notice.message}</p>
			<ActionButton action={action} />
			<output>{outcome}</output>
			<button onClick={notice.dismiss} type="button">
				Dismiss {notice.message}
			</button>
		</article>
	);
}
function commandFailed() {
	return { message: "Command failed" };
}
function Operations({ state }: { readonly state: NoticeScreen }) {
	const { client } = state;
	const list = useQuery(client.api.list.query());
	const failures = { Rejected: commandFailed };
	const notices = {
		onSuccess: (removed: { readonly title: string; readonly expectedVersion: number }) => ({
			action: {
				label: `Undo ${removed.title}`,
				run: state.uninterruptible ? Effect.uninterruptible(client.api.restore.run(removed)) : client.api.restore.run(removed),
			},
			expiresIn: state.expiresIn,
			message: `Removed ${removed.title}`,
		}),
	};
	const remove = useAction(client.api.remove, { concurrent: true, failures, notices });
	const edit = useAction(client.api.edit);
	const breakReads = useAction(client.api.breakReads);
	const form = useCreate(client.api.remove, { failures, initialValues: { title: "blocked" }, notices });
	const titleField = useField(form.form, "title");
	return (
		<>
			{["first", "second", "blocked"].map((title) => (
				<button key={title} onClick={() => remove.dispatch({ title })} type="button">
					Remove {title}
				</button>
			))}
			<button onClick={() => edit.dispatch({ title: "first" })} type="button">
				Edit first
			</button>
			<input name="title" onChange={(event) => titleField.onChange(event.target.value)} value={titleField.value} />
			<button onClick={() => breakReads.dispatch(undefined)} type="button">
				Break refresh
			</button>
			<button onClick={form.save} type="button">
				Submit form
			</button>
			<button onClick={list.refresh} type="button">
				Refresh
			</button>
			<output data-command="">
				{Option.getOrElse(
					Option.map(remove.data, (value) => value.title),
					() => "",
				)}
			</output>
			<output data-pending={list.pending || breakReads.pending || edit.pending} data-rows="">
				{Option.getOrElse(list.data, () => "")}
			</output>
		</>
	);
}
function Screens({ state }: { readonly state: NoticeScreen }) {
	if (state.editor) {
		return <EditorOperations client={state.client} />;
	}
	return <Operations state={state} />;
}
function disposeOnTeardown(teardown: NoticeScreen["teardown"], registry: AtomRegistry.AtomRegistry) {
	if (teardown.disposesRegistry) {
		registry.dispose();
	}
}
function RegistryDisposer({ teardown }: { readonly teardown: NoticeScreen["teardown"] }) {
	const registry = useContext(RegistryContext);
	useLayoutEffect(() => () => disposeOnTeardown(teardown, registry), [registry, teardown]);
	return null;
}
function HostedScreens({ state }: { readonly state: NoticeScreen }) {
	if (!state.screens) {
		return null;
	}
	return <Screens state={state} />;
}
function NoticeScreens({ state }: { readonly state: NoticeScreen }) {
	if (!state.host) {
		return <Screens state={state} />;
	}
	return (
		<NoticeHost render={NoticeCard} runtime={state.clock}>
			<HostedScreens state={state} />
		</NoticeHost>
	);
}
export function NoticeView({ state }: { readonly state: NoticeScreen }) {
	return (
		<StrictMode>
			<SessionBoundary connect={() => state.client} identify={(id: string) => id} recheck={() => undefined} session={state.session}>
				{() => (
					<>
						<RegistryDisposer teardown={state.teardown} />
						<NoticeScreens state={state} />
					</>
				)}
			</SessionBoundary>
		</StrictMode>
	);
}
