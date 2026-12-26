import { Effect } from "effect";

// The file itself as an address, which lives in the page's memory only and is gone with the element that shows it.
export function fileUrl(file: Blob): Effect.Effect<string> {
	return Effect.promise(
		() =>
			new Promise((resolve, reject) => {
				const reader = new FileReader();
				reader.addEventListener("load", () => resolve(String(reader.result)));
				reader.addEventListener("error", () => reject(reader.error ?? new Error("The file could not be read")));
				reader.readAsDataURL(file);
			}),
	);
}
