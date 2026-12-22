export function genreOf(kitName: string): string {
	return [...kitName.trim().split(/\s+/u), "story"].map((word) => `${word.charAt(0).toUpperCase()}${word.slice(1)}`).join(" ");
}
