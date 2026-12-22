import { useAtomValue } from "@effect/atom-react";
import { Effect, Option, Schema } from "effect";
import { useState } from "react";
import { form } from "@shivaedev/form/form.ts";
import { useField, useSubmit } from "@shivaedev/form/react.ts";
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
	typing: "The new version waits until you save",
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

function NoteForm() {
	const [note] = useState(() => form(Schema.Struct({ text: Schema.String }), { initialValues: { text: "" }, onSubmit: () => Effect.void }));
	const text = useField(note, "text");
	const { run: handleSave } = useSubmit(note);
	return (
		<>
			<label>
				Note
				<input onChange={({ target }) => text.onChange(target.value)} value={text.value} />
			</label>
			<button onClick={handleSave} type="button">
				Save note
			</button>
		</>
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

// One screen of the notes app, the same on the web and on a phone, where a person writes a note or removes one.
export function DraftScreen({ client }: { readonly client: NotesClient }) {
	return (
		<main>
			<NoteForm />
			<RemoveNote client={client} />
			<UpdateBar />
		</main>
	);
}
