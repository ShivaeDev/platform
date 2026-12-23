export function pageRoot(): HTMLElement {
	const root = document.getElementById("root");
	if (root === null) {
		throw new Error('The page has no element with the id "root" to show the app in');
	}
	return root;
}
