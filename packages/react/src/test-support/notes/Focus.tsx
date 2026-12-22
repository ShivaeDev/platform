import { useState } from "react";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { useClock } from "#client/adapters/useClock.ts";
import type { AppConnection } from "#client/app.ts";
import { QueryView } from "#client/QueryView.ts";
import { useQuery } from "#client/resultState.ts";
import { useDebouncedValue } from "#client/useDebouncedValue.ts";
import { useDelay } from "#client/useDelay.ts";
import { useNow } from "#client/useNow.ts";
import type { Notes } from "#test/notes/Notes.ts";
import type { Note } from "#test/notes/Store.ts";
import { Titles } from "#test/notes/Titles.tsx";
import { useDeletion } from "#test/notes/useDeletion.ts";

interface FocusProps {
	readonly notes: ContractClient<typeof Notes>;
	readonly runtime: AppConnection["runtime"];
}

const SECOND = 1000;

export function Focus({ notes, runtime }: FocusProps) {
	const now = useNow(SECOND, runtime);
	const clock = useClock(runtime);
	const [started, start] = useState(clock);
	const [text, setText] = useState("");
	const asked = useDebouncedValue(text, "300 millis", runtime);
	return (
		<main>
			<h1>Focus</h1>
			<output aria-label="Focused for">{(now - started) / SECOND} seconds</output>
			<button onClick={() => start(clock())} type="button">
				Start again
			</button>
			<label>
				Find while typing
				<input onChange={(event) => setText(event.target.value)} value={text} />
			</label>
			<QueryView
				content={(found) => (
					<>
						<Titles notes={found} />
						{found.map((note) => (
							<HoldToDelete key={note.id} note={note} notes={notes} runtime={runtime} />
						))}
					</>
				)}
				query={useQuery(notes.find.query({ text: asked }), { keepPreviousData: true })}
			/>
		</main>
	);
}

export function HoldToDelete({ note, notes, runtime }: FocusProps & { readonly note: Note }) {
	const hold = useDelay("450 millis", runtime);
	const remove = useDeletion(notes, { failures: { NotFound: "silent" } });
	return (
		<button
			onPointerCancel={hold.cancel}
			onPointerDown={() => hold.start(() => remove.dispatch({ id: note.id }))}
			onPointerLeave={hold.cancel}
			onPointerUp={hold.cancel}
			type="button"
		>
			Hold to delete {note.title}
		</button>
	);
}
