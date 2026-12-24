import * as Effect from "effect/Effect";

export function domNavigate(url?: string | URL) {
	return Effect.promise(async () => {
		// The current location is read when the navigation runs, after earlier steps have moved it.
		const target = new URL(url ?? window.location.href, window.location.href);
		const response = await window.fetch(target, { credentials: "include", headers: { accept: "text/html" } });
		const html = await response.clone().text();
		window.location.href = response.url;
		document.open();
		document.write(html);
		document.close();
		return response;
	});
}
