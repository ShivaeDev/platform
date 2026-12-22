import { useAtomValue } from "@effect/atom-react";
import { Option } from "effect";
import { useState } from "react";
import { useAction } from "@shivaedev/react/client/resultState.ts";
import { pageUpdate, takePageUpdate } from "#client/pageUpdate.ts";
import { useUnsavedWork } from "#client/useUnsavedWork.ts";

const WORDS = {
	downloading: { button: undefined, text: "Getting the new version" },
	none: undefined,
	ready: { button: "Restart", text: "The new version is ready" },
	tooOld: { button: "Open the store", text: "This app is too old" },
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
	const text = update.status === "ready" && update.unsaved ? "The new version waits until you save" : words.text;
	return (
		<aside>
			<p>{text}</p>
			<Step button={words.button} />
		</aside>
	);
}

// One screen of the notes app, the same on the web and on a phone, where a person writes a note.
export function DraftScreen() {
	const [draft, setDraft] = useState("");
	useUnsavedWork(draft !== "");
	return (
		<main>
			<label>
				Note
				<input onChange={({ target }) => setDraft(target.value)} value={draft} />
			</label>
			<button onClick={() => setDraft("")} type="button">
				Save note
			</button>
			<UpdateBar />
		</main>
	);
}
