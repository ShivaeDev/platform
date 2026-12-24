import { useAtomValue } from "@effect/atom-react";
import { Option } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { useState } from "react";
import { useAction } from "@shivaedev/react/client/resultState.ts";
import { lightTap } from "#client/lightTap.ts";
import { canShare, share } from "#client/share.ts";
import { type StoreUpdate, storeUpdate, updateFromStore } from "#client/storeUpdate.ts";

function wording(update: StoreUpdate) {
	switch (update.status) {
		case "available":
			return update.inApp ? { button: "Update", text: "A new version is out" } : { button: "Open the store", text: "A new version is in the store" };
		case "downloading":
			return { text: update.progress === undefined ? "Downloading" : `Downloading, ${Math.round(update.progress * 100)}%` };
		case "ready":
			return { button: "Restart", text: "The new version is ready" };
		case "none":
			return undefined;
	}
}

function Step({ button }: { readonly button: string | undefined }) {
	const { cause, dispatch } = useAction(updateFromStore);
	if (button === undefined) {
		return null;
	}
	return (
		<div>
			<button onClick={() => dispatch()} type="button">
				{button}
			</button>
			<p role="status">{Option.isSome(cause) ? "That did not work" : ""}</p>
		</div>
	);
}

function StoreUpdateBar() {
	const shown = wording(useAtomValue(storeUpdate));
	if (shown === undefined) {
		return null;
	}
	return (
		<aside>
			<p>{shown.text}</p>
			<Step button={shown.button} />
		</aside>
	);
}

const shareNote = Atom.fn<void>()(() => share({ text: "Buy milk", url: "https://notes.example.com/notes/1" }));

function ShareNote() {
	const { cause, dispatch } = useAction(shareNote);
	if (!canShare()) {
		return null;
	}
	return (
		<div>
			<button onClick={() => dispatch()} type="button">
				Share note
			</button>
			<p role="alert">{Option.isSome(cause) ? "Could not share" : ""}</p>
		</div>
	);
}

// One screen of the notes app, the same on the web and on a phone.
export function NoteScreen() {
	const [saved, setSaved] = useState(0);
	const [reading, setReading] = useState(true);
	if (!reading) {
		return (
			<button onClick={() => setReading(true)} type="button">
				Back to the note
			</button>
		);
	}
	return (
		<main>
			<button
				onClick={() => {
					lightTap();
					setSaved(saved + 1);
				}}
				type="button"
			>
				Save note
			</button>
			<button onClick={() => setReading(false)} type="button">
				Leave the note
			</button>
			<output>{saved} saved</output>
			<ShareNote />
			<StoreUpdateBar />
		</main>
	);
}
