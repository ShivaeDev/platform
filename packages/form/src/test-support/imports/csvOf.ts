import { dayAt, HEADINGS, type Member } from "#test/imports/members.ts";

// A German and an American Excel write the same cells as text.
export type Country = "american" | "german";

const DAY = 86_400_000;
const SERIAL_OF_1970 = 25_569;

function dayIn(country: Country, text: string) {
	const [year = "", month = "", day = ""] = text.split("-");
	return country === "german" ? `${day}.${month}.${year}` : `${Number(month)}/${Number(day)}/${year}`;
}

function momentIn(country: Country, at: Date) {
	const local = at.getTime() - at.getTimezoneOffset() * 60_000;
	return `${dayIn(country, dayAt(Math.floor(local / DAY) + SERIAL_OF_1970))} 18:30`;
}

function cellsOf(country: Country, { allergies, at, children, fee, knows, name, note, paid, place, role, since }: Member) {
	const answer = knows === true ? "Yes" : "No";
	return [
		name,
		dayIn(country, since),
		at === null ? "" : momentIn(country, at),
		fee === null ? "" : fee.toLocaleString(country === "german" ? "de-DE" : "en-US", { minimumFractionDigits: 2 }),
		paid ? "Paid" : "Open",
		knows === null ? "" : answer,
		role ?? "",
		allergies.join(", "),
		children.join(", "),
		place.room,
		note ?? "",
	];
}

export function csvOf(country: Country, members: readonly Member[]) {
	return [HEADINGS, ...members.map((member) => cellsOf(country, member))]
		.map((cells) => cells.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(country === "german" ? ";" : ","))
		.join("\r\n");
}
