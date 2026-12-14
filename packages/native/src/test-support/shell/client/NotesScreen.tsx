import { Link } from "@tanstack/react-router";
import { useSignOut } from "@shivaedev/react/client/adapters/useSignOut.ts";
import type { RegisteredAuth } from "@shivaedev/react/client/module.ts";
import { BrowserDialog } from "#test/shell/client/BrowserDialog.tsx";
import { DialogWithMenu } from "#test/shell/client/DialogWithMenu.tsx";
import { OwnDialog } from "#test/shell/client/OwnDialog.tsx";

export function NotesScreen({ auth, titles }: { readonly auth: RegisteredAuth; readonly titles: readonly string[] }) {
	const signOut = useSignOut(auth.signOut);
	return (
		<main>
			<h1>Your notes</h1>
			<ul>
				{titles.map((title) => (
					<li key={title}>{title}</li>
				))}
			</ul>
			<OwnDialog button="Delete all" label="Delete every note?" role="alertdialog" />
			<OwnDialog button="Rename" label="Rename the list" role="dialog" />
			<OwnDialog button="Sort" closed="display" label="Sort the notes" role="dialog" />
			<OwnDialog button="Filter" closed="opacity" label="Filter the notes" role="dialog" />
			<OwnDialog button="Print" closed="visibility" label="Print the notes" role="dialog" />
			<OwnDialog button="Menu" closed="inert" label="Every list" role="dialog" />
			<DialogWithMenu />
			<OwnDialog button="Upgrade" ignoresEscape label="Upgrade to go on" role="dialog" />
			<BrowserDialog />
			<button onClick={() => signOut.dispatch()} type="button">
				Sign out
			</button>
			<Link to="/settings">Settings</Link>
		</main>
	);
}
