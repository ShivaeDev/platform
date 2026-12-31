// A page stops drawing what it closes, so a picture of it slides away. One that closed by itself has been through its way out.
export function slidesOut(node: HTMLElement) {
	if (node.querySelector("[data-closed], [data-ending-style]") !== null || typeof node.showPopover !== "function") {
		return;
	}
	const picture = document.importNode(node, true);
	picture.inert = true;
	picture.ariaHidden = "true";
	for (const each of [picture, ...picture.querySelectorAll("*")]) {
		for (const name of ["id", "name", "role"]) {
			each.removeAttribute(name);
		}
	}
	document.body.append(picture);
	picture.showPopover();
	const layers = [...picture.children].flatMap((layer) => [layer, ...layer.querySelectorAll(":scope > .kit-popup")]);
	picture.getBoundingClientRect();
	for (const layer of layers) {
		layer.setAttribute("data-ending-style", "");
	}
	void Promise.allSettled(picture.getAnimations({ subtree: true }).map(({ finished }) => finished)).then(() => picture.remove());
}
