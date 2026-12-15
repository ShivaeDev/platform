import { Link, Outlet, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { BrowserDialog } from "#test/shell/client/BrowserDialog.tsx";
import { DialogWithMenu } from "#test/shell/client/DialogWithMenu.tsx";
import { OwnDialog } from "#test/shell/client/OwnDialog.tsx";
import { FadingDialog } from "#test/tabbed/FadingDialog.tsx";
import { NotesTabs } from "#test/tabbed/NotesTabs.tsx";

// A screen that moves in over the one the person leaves, which stays in the page until it has moved out.
function NextScreen() {
	const [shown, setShown] = useState(false);
	const next = (
		<section>
			<NotesTabs selected="tags" />
		</section>
	);
	const drawn = shown ? next : null;
	return (
		<>
			<button onClick={() => setShown(!shown)} type="button">
				Slide
			</button>
			{drawn}
		</>
	);
}

export function Notes() {
	const [unread, setUnread] = useState(0);
	const [tagged, setTagged] = useState(false);
	function handleReadAll() {
		setUnread(0);
		setTagged(false);
	}
	return (
		<main>
			<h1>Your notes</h1>
			<Link to="/note">Buy milk</Link>
			<Link to="/tags">All tags</Link>
			<Link to="/draft">New note</Link>
			<Link to="/archive">Old notes</Link>
			<button onClick={() => setUnread(unread + 1)} type="button">
				Receive a note
			</button>
			<button onClick={() => setTagged(true)} type="button">
				Receive a tag
			</button>
			<button onClick={handleReadAll} type="button">
				Read all
			</button>
			<label>
				Search <input type="text" />
			</label>
			<OwnDialog button="Rename" label="Rename the list" role="dialog" />
			<OwnDialog button="Menu" closed="inert" label="Every list" role="dialog" />
			<FadingDialog />
			<DialogWithMenu />
			<NextScreen />
			<BrowserDialog />
			<NotesTabs selected="notes" tagged={tagged} unread={unread} />
		</main>
	);
}

export function Note() {
	return (
		<main>
			<h1>Buy milk</h1>
			<Link to="/draft">Edit</Link>
			<NotesTabs selected="notes" />
		</main>
	);
}

// A screen with text that nobody saved keeps the person until it is empty.
export function Tags() {
	const [name, setName] = useState("");
	const [refused, setRefused] = useState(0);
	const { history } = useRouter();
	useEffect(() => {
		function refuses() {
			const unsaved = name !== "";
			if (unsaved) {
				setRefused((count) => count + 1);
			}
			return unsaved;
		}
		return history.block({ blockerFn: refuses, enableBeforeUnload: false });
	}, [history, name]);
	return (
		<main>
			<h1>Your tags</h1>
			<label>
				New tag <input onChange={(event) => setName(event.target.value)} type="text" value={name} />
			</label>
			<output>Refused {refused}</output>
			<NotesTabs selected="tags" />
		</main>
	);
}

export function Draft() {
	return (
		<main>
			<h1>New note</h1>
			<Link to="/note">Save</Link>
		</main>
	);
}

export function Root() {
	return <Outlet />;
}
