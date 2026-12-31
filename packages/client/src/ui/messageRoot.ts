import { pageRoot } from "#adapters/pageRoot.ts";

// Where a message stands in place of an app that did not open. An app that opens later clears the page while the message is still
// mounted, so the message has an element of its own that can go with everything in it.
export function messageRoot(): Element {
	const root = document.createElement("div");
	pageRoot().replaceChildren(root);
	return root;
}
