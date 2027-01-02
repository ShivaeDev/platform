const MOST = 60;

// The name that a computer and an Android phone show for the download. What a file name cannot hold becomes a space.
export function fileName(title: string) {
	const name = title
		.toWellFormed()
		.replaceAll(/[\s\p{Cc}\\/:*?"<>|]+/gu, " ")
		.trim();
	const short = [...(name || "event")].slice(0, MOST).join("");
	return encodeURIComponent(`${short}.ics`).replaceAll(/['()]/gu, (character) => `%${character.charCodeAt(0).toString(16)}`);
}
