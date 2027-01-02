import { Schema } from "effect";
import { Day } from "@shivaedev/identity/day.ts";
import type { Columns } from "@shivaedev/table/Columns.ts";
import { readColumns } from "@shivaedev/table/readColumns.ts";
import { readRows } from "@shivaedev/table/readRows.ts";
import { sheetOf } from "@shivaedev/table/sheetOf.ts";
import type { RowFields } from "#ui/types/RowFields.ts";

const Words = Schema.String.check(Schema.isPattern(/^[A-Za-zäöß=+@"'<&_ -]{1,12}$/u), Schema.isTrimmed(), Schema.isNonEmpty());
const Cents = Schema.Int.check(Schema.isBetween({ maximum: 99_999_999, minimum: -99_999_999 }));
const Serial = Schema.Int.check(Schema.isBetween({ maximum: 70_000, minimum: 61 }));
const Allergies = Schema.Array(Schema.Literals(["milk", "nuts"]));
const Role = Schema.NullOr(Schema.Literals(["coach", "member"]));

// What a law draws. Its days are numbers, because those can be made smaller when the law breaks.
const Drawn = Schema.Struct({
	allergies: Allergies.check(Schema.isUnique()),
	at: Schema.NullOr(Serial),
	children: Schema.Array(Words).check(Schema.isMaxLength(3)),
	fee: Schema.NullOr(Cents),
	knows: Schema.NullOr(Schema.Boolean),
	name: Words,
	note: Schema.NullOr(Words),
	paid: Schema.Boolean,
	role: Role,
	room: Words,
	since: Serial,
});
export const DrawnMembers = Schema.Array(Drawn).check(Schema.isMaxLength(6));

const Member = Schema.Struct({
	allergies: Allergies,
	at: Schema.NullOr(Schema.Date),
	children: Schema.Array(Schema.String),
	fee: Schema.NullOr(Schema.Number),
	knows: Schema.NullOr(Schema.Boolean),
	name: Schema.Trim.check(Schema.isNonEmpty()),
	note: Schema.NullOr(Schema.String),
	paid: Schema.Boolean,
	place: Schema.Struct({ room: Schema.String }),
	role: Role,
	since: Day,
});
export type Member = typeof Member.Type;
export const Members = Schema.Array(Member);

const areSame = Schema.toEquivalence(Members);
export function isSame(one: unknown, other: unknown) {
	return Schema.is(Members)(one) && Schema.is(Members)(other) && areSame(one, other);
}

export function dayAt(serial: number) {
	return new Date(Date.UTC(1899, 11, 30 + serial)).toISOString().slice(0, 10);
}

export function membersOf(drawn: typeof DrawnMembers.Type): readonly Member[] {
	return drawn.map(({ at, fee, room, since, ...rest }) => ({
		...rest,
		at: at === null ? null : new Date(`${dayAt(at)}T18:30:00`),
		fee: fee === null ? null : fee / 100,
		place: { room },
		since: Day.make(dayAt(since)),
	}));
}

const allergies = { milk: "Milk", nuts: "Nuts" };
const paid = { false: "Open", true: "Paid" };
// A file has no zone, so the table writes a time as this device shows it.
const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
const roles = { coach: "Coach", member: "Member" };

export const HEADINGS = ["Name", "Since", "Seen", "Fee", "Paid", "Knows", "Role", "Allergies", "Children", "Room", "Note"];

export function importColumns(member: RowFields<typeof Member.fields>) {
	return [
		member.name("Name"),
		member.since("Since"),
		member.at("Seen", { zone }),
		member.fee("Fee"),
		member.paid("Paid", paid),
		member.knows("Knows"),
		member.role("Role", roles),
		member.allergies("Allergies", allergies),
		member.children("Children"),
		member.place.room("Room"),
		member.note("Note"),
	];
}

function tableColumns(member: Columns<never, Member>) {
	return [
		member("Name", ({ name }) => name),
		member.since("Since", (day) => day.split("-").toReversed().join(".")),
		member.at("Seen", (at) => at.toLocaleDateString()),
		member.fee("Fee", (fee) => `${fee.toLocaleString("de-DE", { minimumFractionDigits: 2 })} €`, { none: "No fee" }),
		member.paid("Paid", paid),
		member.knows("Knows", { false: "No", true: "Yes" }),
		member.role("Role", roles),
		member("Allergies", (each) => each.allergies.map((allergy) => allergies[allergy]).join(", ")),
		member.children("Children"),
		member("Room", ({ place }) => place.room),
		member.note("Note"),
	];
}

export function tableOf(members: readonly Member[]) {
	const columns = readColumns<never>(tableColumns);
	const rows: readonly object[] = members;
	return sheetOf({ columns, matching: readRows(rows, columns) });
}
