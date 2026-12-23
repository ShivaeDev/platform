import { useRouteContext } from "@tanstack/react-router";
import { Cause, Option, Schema } from "effect";
import type { CSSProperties, ReactNode } from "react";
import { useAction } from "@shivaedev/react/client/resultState.ts";
import type { SessionRouteContext } from "@shivaedev/react/client/sessionRoot.ts";
import type { ConsentRequest } from "#client/adapters/consentCalls.ts";
import { ConsentHeading, ConsentMessage } from "#client/ConsentMessage.tsx";
import { ConsentPowers } from "#client/ConsentPowers.tsx";
import type { ConsentViewProps } from "#client/ConsentView.tsx";

// An app compiles Tailwind classes from its own files and the ready admin pages only, so this page carries its style itself.
const button: CSSProperties = {
	border: "1px solid var(--border)",
	borderRadius: "0.375rem",
	cursor: "pointer",
	flex: 1,
	font: "inherit",
	fontWeight: 500,
	minHeight: "2.75rem",
	padding: "0.5rem 1rem",
};
const muted: CSSProperties = { color: "var(--muted-foreground)", fontSize: "0.875rem" };

const isPerson = Schema.is(Schema.Struct({ user: Schema.Struct({ email: Schema.String, name: Schema.String }) }));

interface ConsentQuestionProps extends ConsentViewProps {
	readonly asked: ConsentRequest;
	readonly query: string;
}

export function ConsentQuestion({ app, asked: { answersTo, name, staysConnected }, calls, query }: ConsentQuestionProps) {
	const answer = useAction(calls.answer);
	const { session }: SessionRouteContext = useRouteContext({ strict: false });
	const person = session();
	if (!isPerson(person)) {
		return null;
	}
	if (Option.isSome(answer.data)) {
		return <ConsentMessage title="Done.">You can go back to your program.</ConsentMessage>;
	}
	function answers(accept: boolean) {
		return () => answer.dispatch({ accept, "oauth_query": query });
	}
	return (
		<>
			<ConsentHeading>Let a program use {app} as you?</ConsentHeading>
			<dl style={{ display: "grid", gap: "0.75rem", gridTemplateColumns: "minmax(0, 1fr)", margin: 0 }}>
				<Fact label="Program">
					<ProgramName name={name} />
				</Fact>
				<Fact label="Your answer goes to">{answersTo}</Fact>
				<Fact label="Signed in as">
					{person.user.name} · {person.user.email}
				</Fact>
			</dl>
			<ConsentPowers app={app} staysConnected={staysConnected} />
			<Refusal cause={answer.cause} />
			<p style={{ margin: 0 }}>Allow only if you started this yourself just now.</p>
			<div style={{ display: "flex", gap: "0.75rem" }}>
				<button disabled={answer.pending} onClick={answers(false)} style={button} type="button">
					Not now
				</button>
				<button
					disabled={answer.pending}
					onClick={answers(true)}
					style={{ ...button, background: "var(--primary)", color: "var(--primary-foreground)" }}
					type="button"
				>
					Allow
				</button>
			</div>
		</>
	);
}

function Fact({ children, label }: { readonly children: ReactNode; readonly label: string }) {
	return (
		<div>
			<dt style={muted}>{label}</dt>
			<dd style={{ margin: 0 }}>{children}</dd>
		</div>
	);
}

// A long name stays on its line, so that a program cannot write the lines below it.
function ProgramName({ name }: { readonly name: string | undefined }) {
	if (name === undefined) {
		return "It gave no name.";
	}
	return (
		<>
			<bdi style={{ display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{name}</bdi>
			<span style={muted}>It chose this name itself.</span>
		</>
	);
}

function Refusal({ cause }: { readonly cause: Option.Option<Cause.Cause<{ readonly _tag: string; readonly message: string }>> }) {
	if (Option.isNone(cause)) {
		return null;
	}
	const tooMany = Option.filter(Cause.findErrorOption(cause.value), ({ _tag }) => _tag === "TooManyRequests");
	return (
		<p role="alert" style={{ margin: 0 }}>
			{Option.match(tooMany, { onNone: () => "That did not work. Connect again from your program.", onSome: ({ message }) => message })}
		</p>
	);
}
