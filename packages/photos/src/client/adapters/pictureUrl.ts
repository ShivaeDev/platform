import { Effect } from "effect";

// The picture itself as an address, which lives in the page's memory only and is gone with the element that shows it.
export function pictureUrl(photo: Blob): Effect.Effect<string> {
	return Effect.promise(
		() =>
			new Promise((resolve, reject) => {
				const reader = new FileReader();
				reader.addEventListener("load", () => resolve(String(reader.result)));
				reader.addEventListener("error", () => reject(reader.error ?? new Error("The photo could not be read")));
				reader.readAsDataURL(photo);
			}),
	);
}
