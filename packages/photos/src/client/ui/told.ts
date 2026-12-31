import type { Tiles } from "#client/ui/photoTiles.ts";

export function altOf(many: boolean, index: number) {
	return many ? `Photo ${index + 1}` : "Your photo";
}

// What a screen reader tells of the photos as they are sent, in every look. It waits until none is on its way.
export function told({ many, photos }: Pick<Tiles, "many" | "photos">) {
	if (photos.some(({ sending }) => sending)) {
		return many ? "Photos are on their way" : "Your photo is on its way";
	}
	const failed = photos.flatMap(({ problem }, index) => (problem ? [`${altOf(many, index)}: ${problem}`] : []));
	if (failed.length > 0) {
		return failed.join(" ");
	}
	const there = many ? "Photos have arrived" : "Your photo has arrived";
	return photos.some(({ url }) => url) ? there : "";
}
