import { CatchBoundary, type ErrorComponentProps } from "@tanstack/react-router";
import type { Effect } from "effect";
import { useState } from "react";
import { QueryView } from "#client/QueryView.ts";
import { useQuery } from "#client/resultState.ts";
import { useConnectionStatus } from "#client/useConnectionStatus.ts";
import type { connect } from "#test/connection/connect.ts";

type Client = Effect.Success<ReturnType<typeof connect>>;
function Note({ notes }: Pick<Client, "notes">) {
	const note = useQuery(notes.get.query());
	return (
		<>
			<button onClick={note.refresh} type="button">
				Refresh note
			</button>
			<QueryView
				content={(value) => <output>{value}</output>}
				failure={(error) => <p role="alert">{error.message}</p>}
				loading={() => <output>Loading</output>}
				query={note}
			/>
		</>
	);
}
function OpenNote({ notes, open }: Pick<Client, "notes"> & { readonly open: boolean }) {
	if (!open) {
		return null;
	}
	return <Note notes={notes} />;
}
export function View({ notes, summary }: Pick<Client, "notes" | "summary">) {
	const count = useQuery(summary.get.query());
	const connection = useConnectionStatus();
	const [showNote, setShowNote] = useState(true);
	return (
		<article>
			<button onClick={() => setShowNote(false)} type="button">
				Close note
			</button>
			<p role="status">{connection}</p>
			<OpenNote notes={notes} open={showNote} />
			<QueryView
				content={(value) => <output>{value}</output>}
				failure={(error) => <p role="alert">{error.message}</p>}
				loading={() => <output>Loading</output>}
				query={count}
			/>
		</article>
	);
}

function Refusal({ error }: ErrorComponentProps) {
	const message = error instanceof Error ? error.message : "an unknown failure";
	return <p role="alert">{message}</p>;
}
function Status() {
	return <p role="status">{useConnectionStatus()}</p>;
}
export function UnprovidedStatus() {
	return (
		<CatchBoundary errorComponent={Refusal} getResetKey={() => "status"}>
			<Status />
		</CatchBoundary>
	);
}
