export interface Shown {
	readonly after: string;
	readonly before: string;
	readonly decimals: number;
	readonly groups: boolean;
	readonly number: number;
}

const NUMBER = /^(?<before>[^\d]*?)(?<minus>[-−–]?)(?<currency>[^\d-]*)(?<digits>\d(?:[\d.,'’\s]*\d)?)(?<after>[^\d]*)$/u;
const WHOLE = /^(?:\d+|\d{1,3}(?:[^\d]\d{2,3})*[^\d]\d{3})$/u;

// The words are for people, and the value is known, so of 1.234 as a thousand and as a fraction the one that fits it was meant.
export function readings(text: string): readonly Shown[] {
	const { after = "", before = "", currency = "", digits = "", minus = "" } = NUMBER.exec(text)?.groups ?? {};
	return [".", ","].flatMap((point) => {
		const [whole = "", part = "", ...rest] = digits.split(point);
		if (rest.length > 0 || !WHOLE.test(whole)) {
			return [];
		}
		const number = Number(`${whole.replace(/[^\d]/gu, "")}.${part || "0"}`);
		const groups = /\d[^\d]\d/u.test(whole);
		return [{ after, before: before + currency, decimals: part.length, groups, number: minus === "" ? number : -number }];
	});
}
