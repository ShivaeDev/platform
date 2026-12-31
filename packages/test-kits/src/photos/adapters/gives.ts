import { Effect } from "effect";

// The next picker that the page opens is answered with these photos, or closed again without any.
export function givesPhotos(photos: readonly Uint8Array<ArrayBuffer>[]) {
	const files = photos.map((photo, at) => new File([photo], `photo-${at + 1}.jpg`, { type: "image/jpeg" }));
	return Effect.sync(() => {
		Object.assign(HTMLInputElement.prototype, {
			showPicker(this: HTMLInputElement) {
				Reflect.deleteProperty(HTMLInputElement.prototype, "showPicker");
				Object.defineProperty(this, "files", { value: files });
				queueMicrotask(() => this.dispatchEvent(new Event(files.length > 0 ? "change" : "cancel")));
			},
		});
	});
}
