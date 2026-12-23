import { useAtomValue } from "@effect/atom-react";
import { Option } from "effect";
import { useAction } from "@shivaedev/react/client/resultState.ts";
import { pageUpdate, takePageUpdate } from "#client/pageUpdate.ts";
import type { NotesClient } from "#test/updates/removals.ts";

const WORDS = {
	downloading: { button: undefined, text: "Getting the new version" },
	none: undefined,
	ready: { button: "Restart", text: "The new version is ready" },
	tooOld: { button: "Open the store", text: "This app is too old" },
} as const;

const WAITS = {
	nothing: WORDS.ready.text,
	saving: "The new version waits until your change is saved",
} as const;

function Step({ button }: { readonly button: string | undefined }) {
	const { cause, dispatch } = useAction(takePageUpdate);
	if (button === undefined) {
		return null;
	}
	return (
		<>
			<button onClick={() => dispatch()} type="button">
				{button}
			</button>
			<p role="status">{Option.isSome(cause) ? "That did not work" : ""}</p>
		</>
	);
}

function UpdateBar() {
	const update = useAtomValue(pageUpdate);
	const words = WORDS[update.status];
	if (words === undefined) {
		return null;
	}
	const text = update.status === "ready" ? WAITS[update.waitsFor] : words.text;
	return (
		<aside>
			<p>{text}</p>
			<Step button={words.button} />
		</aside>
	);
}

function RemoveNote({ client }: { readonly client: NotesClient }) {
	const { dispatch } = useAction(client.api.notes.remove);
	return (
		<button onClick={() => dispatch({ id: 1 })} type="button">
			Remove note
		</button>
	);
}

// One screen of the notes app, the same on the web and on a phone, where a person removes a note.
export function NoteScreen({ client }: { readonly client: NotesClient }) {
	return (
		<main>
			<RemoveNote client={client} />
			<UpdateBar />
		</main>
	);
}
