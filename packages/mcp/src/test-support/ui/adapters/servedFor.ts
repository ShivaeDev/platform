import { runInThisContext } from "node:vm";
import { showsLastLook } from "@shivaedev/contract/adapters/lastLook.ts";

// The browser runs what the host writes into the page of this person, before the app's code.
export function servedFor(person: string) {
	const root = document.createElement("div");
	root.id = "root";
	document.body.append(root);
	runInThisContext(showsLastLook(person));
	root.remove();
}
