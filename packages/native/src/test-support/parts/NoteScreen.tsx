import { Option } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { useState } from "react";
import { NoticeHost } from "@shivaedev/react/client/notices.ts";
import { useAction } from "@shivaedev/react/client/resultState.ts";
import { lightTap } from "#client/lightTap.ts";
import { canShare, share } from "#client/share.ts";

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
	return (
		<NoticeHost>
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
				<output>{saved} saved</output>
				<ShareNote />
			</main>
		</NoticeHost>
	);
}
