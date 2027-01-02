function plain(word: string) {
	return word
		.normalize("NFKD")
		.replace(/[^\p{L}]/gu, "")
		.toLowerCase();
}

const LANGUAGES = ["en", "de", "es", "fr", "it", "nl"];
const MONTHS = LANGUAGES.flatMap((language) => {
	const format = new Intl.DateTimeFormat(language, { month: "long", timeZone: "UTC" });
	return Array.from({ length: 12 }, (_, month) => [plain(format.format(Date.UTC(2026, month))), month + 1] as const);
});

function monthOf(word: string) {
	// A German Excel shortens März to Mrz.
	const start = plain(word).replace(/^mrz$/u, "marz");
	const [month, ...others] = new Set(MONTHS.flatMap(([name, at]) => (name.startsWith(start) ? [at] : [])));
	return start.length >= 3 && others.length === 0 ? month : undefined;
}

const WEEKDAY = /^\p{L}+\.?,?\s+(?=\d)(?=.*\d[./-]\d|.*\p{L})/u;
const DAY_FIRST = /^(?<day>\d{1,2})[.\s-]+(?<month>\p{L}+)[.,\s-]+(?<year>\d{4}|\d{2})$/u;
const MONTH_FIRST = /^(?<month>\p{L}+)\.?\s(?<day>\d{1,2}),?\s(?<year>\d{4})$/u;

// 3 Dec 2026 and Mar 10, 2026 as 3.12.2026 and 10.3.2026, and a weekday in front is no part of a day.
export function withMonthNumber(given: string) {
	const text = given.replace(WEEKDAY, (word) => (monthOf(word) === undefined ? "" : word));
	const { day, month = "", year } = (DAY_FIRST.exec(text) ?? MONTH_FIRST.exec(text))?.groups ?? {};
	const number = monthOf(month);
	return number === undefined ? text : `${day}.${number}.${year}`;
}
