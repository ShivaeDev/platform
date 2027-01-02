// A browser hides a page before it goes, which is a page's last chance to keep something.
export function hidesPage() {
	const visibility = Object.getOwnPropertyDescriptor(document, "visibilityState");
	Object.defineProperty(document, "visibilityState", { configurable: true, value: "hidden" });
	document.dispatchEvent(new Event("visibilitychange"));
	if (visibility === undefined) {
		Reflect.deleteProperty(document, "visibilityState");
	} else {
		Object.defineProperty(document, "visibilityState", visibility);
	}
}
