import type { Opened } from "#ui/sheet/Opened.ts";
import type { Found } from "#ui/sheet/readRows.ts";
import type { Answers } from "#ui/sheet/written/Writing.ts";

function dayIn(day: string | undefined, month: string | undefined) {
	return new Date(Date.UTC(2000, Number(month) - 1, Number(day))).toLocaleDateString(undefined, { day: "numeric", month: "long", timeZone: "UTC" });
}

// Whoever writes 1.234 for a thousand would read it so in an answer as well.
function amountOf(value: number) {
	const whole = Math.trunc(value);
	return whole === value ? String(value) : `Between ${Math.min(whole, whole + Math.sign(value))} and ${Math.max(whole, whole + Math.sign(value))}`;
}

// Both answers to what the file writes and nobody can know, each in full words.
export function questionsOn(file: string, { unclear }: Found, answers: Answers): Opened["questions"] {
	const { decimal, first, swapped } = unclear;
	const [, month, day] = (swapped ?? "").slice(0, 10).split("-");
	const { one, other } = /(?<one>\d{1,2})[./-]\s?(?<other>\d{1,2})/u.exec(first ?? "")?.groups ?? {};
	return [
		first !== undefined && {
			name: `Which day is ${first} in ${file}?`,
			picks: [
				{ answers: { ...answers, first: "day" as const }, words: dayIn(one, other) },
				{ answers: { ...answers, first: "month" as const }, words: dayIn(other, one) },
			],
		},
		swapped !== undefined && {
			name: `Which day is ${dayIn(day, month)} in ${file}? Excel may have swapped the day and the month.`,
			picks: [
				{ answers: { ...answers, swapped: false }, words: dayIn(day, month) },
				{ answers: { ...answers, swapped: true }, words: dayIn(month, day) },
			],
		},
		decimal !== undefined && {
			name: `How much is ${decimal} in ${file}?`,
			picks: ([",", "."] as const).map((sign) => {
				const amount = /-?\d[\d.,]*/u.exec(decimal)?.[0] ?? "";
				const plain = amount.replace(sign === "," ? /\./gu : /,/gu, "").replace(",", ".");
				return { answers: { ...answers, decimal: sign }, words: amountOf(Number(plain)) };
			}),
		},
	].filter((question) => question !== false);
}
