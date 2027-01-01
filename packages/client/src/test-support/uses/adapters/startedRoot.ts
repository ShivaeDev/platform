import { runInThisContext } from "node:vm";
import { showsLastLook } from "@shivaedev/contract/adapters/lastLook.ts";

// The browser has the page that the host serves to this person, and the app's code has not run yet.
export function startedRoot(person: string) {
	const root = document.createElement("div");
	root.id = "root";
	document.body.append(root);
	runInThisContext(showsLastLook(person));
	return root;
}
