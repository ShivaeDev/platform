import { useState } from "react";
import { useClock } from "#client/adapters/useClock.ts";
import { QueryView } from "#client/QueryView.ts";
import { useQuery } from "#client/resultState.ts";
import { useClient } from "#client/useClient.ts";
import { useDebouncedValue } from "#client/useDebouncedValue.ts";
import { useDelay } from "#client/useDelay.ts";
import { useNow } from "#client/useNow.ts";
import { Notes } from "#test/notes/Notes.ts";
import type { Note } from "#test/notes/Store.ts";
import { Titles } from "#test/notes/Titles.tsx";
import { useDeletion } from "#test/notes/useDeletion.ts";

const SECOND = 1000;

export function Focus() {
	const clock = useClock();
	const [started, start] = useState(clock);
	const seconds = useNow((now) => Math.floor((now - started) / SECOND), "1 second");
	const [text, setText] = useState("");
	const asked = useDebouncedValue(text, "300 millis");
	return (
		<main>
			<h1>Focus</h1>
			<output aria-label="Focused for">{seconds} seconds</output>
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
							<HoldToDelete key={note.id} note={note} />
						))}
					</>
				)}
				query={useQuery(useClient(Notes).find.query({ text: asked }), { keepPreviousData: true })}
			/>
		</main>
	);
}

export function HoldToDelete({ note }: { readonly note: Note }) {
	const hold = useDelay("450 millis");
	const remove = useDeletion({ failures: { NotFound: "silent" } });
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
