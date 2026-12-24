import { PAYLOAD_LIMIT } from "#wire.ts";

const characters = new Intl.Segmenter();

export function shortened(text: string, fits: (text: string) => boolean): string {
	if (text === "" || fits(text)) {
		return text;
	}
	// Nothing past the limit can fit, so a very long text costs no more than a long one.
	const parts = Array.from(characters.segment(text.slice(0, PAYLOAD_LIMIT)), ({ segment }) => segment);
	function beginning(length: number) {
		return `${parts.slice(0, length).join("")}…`;
	}
	let kept = 0;
	let tooMany = parts.length;
	while (tooMany - kept > 1) {
		const middle = Math.floor((kept + tooMany) / 2);
		if (fits(beginning(middle))) {
			kept = middle;
		} else {
			tooMany = middle;
		}
	}
	return beginning(kept);
}
