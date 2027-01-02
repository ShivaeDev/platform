// A view can only throw.
export function neverStands(followers: readonly (string | undefined)[]): never {
	throw new Error(`These fields follow each other, or something that is new each time: ${followers.join(", ")}. Let one of them stand by itself`);
}
