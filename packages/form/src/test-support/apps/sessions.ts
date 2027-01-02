import { Effect, Schema } from "effect";
import type { Saves } from "#test/apps/exercise.ts";
import { form } from "#ui/form.ts";
import { viewOf } from "#ui/viewOf.ts";

type Clients = readonly (readonly [id: string, name: string])[];
type Times = readonly (readonly [at: Date, words: string])[];
type Known = Partial<Record<typeof PlaceKind.Type, string>>;

const Word = Schema.Trim.check(Schema.isMaxLength(300));
const PlaceKind = Schema.Literals(["online", "place", "phone"]);
const Where = Schema.Struct({
	minutes: Schema.Int.check(Schema.isBetween({ maximum: 480, minimum: 10 })),
	placeDetail: Schema.Trim.check(Schema.isMaxLength(200)),
	placeKind: PlaceKind,
});

export const Booking = Schema.Struct({
	...Where.fields,
	clientId: Schema.String,
	id: Schema.String.pipe(Schema.withConstructorDefault(Effect.sync(() => crypto.randomUUID()))),
	startsAt: Schema.DateFromString,
	weeks: Schema.Literals([0, 1, 3, 7]).pipe(Schema.withConstructorDefault(Effect.succeed(0 as const))),
	word: Word,
});
export const SendTimes = Schema.Struct({
	clientIds: Schema.Array(Schema.String).check(Schema.isMinLength(1, { message: "Pick somebody" })),
	note: Word,
	times: Schema.Array(Schema.Date).check(Schema.isMinLength(1, { message: "Pick a time" })),
});

const places = { online: "Online", phone: "Phone", place: "In person" };
const asks = { online: "Link", phone: "Number", place: "Address" };
function wherePlace(known: Known) {
	return viewOf(Where, ({ minutes, placeDetail, placeKind }, { row }) => [
		placeKind("Where", places, { sets: (kind) => ({ placeDetail: known[kind] ?? "" }) }),
		row(placeDetail(asks[placeKind.value ?? "online"]), minutes("Minutes")),
	]);
}

// Marginalia's forms for a coach's sessions.
export function bookSession(book: Saves<typeof Booking, typeof Booking.Type>) {
	return form(book, (session, ui, { clients, known, zone }: { readonly clients: Clients; readonly known: Known; readonly zone: string }) => [
		session.clientId("Client", clients),
		session.startsAt("When", { zone }),
		session.weeks("Repeat", { 0: "Once", 1: "2 weeks", 3: "4 weeks", 7: "8 weeks" }),
		...wherePlace(known)(session, ui),
		session.word("Word to them"),
		ui.save(session.weeks.value ? `Book ${session.weeks.value + 1} sessions` : "Book session"),
	]);
}

export function sendTimes(send: Saves<typeof SendTimes, typeof SendTimes.Type>) {
	return form(send, (offer, { save }, { clients, free }: { readonly clients: Clients; readonly free: Times }) => [
		offer.clientIds("To", clients),
		offer.times("Times", free),
		offer.note("Word to them"),
		save(`Send ${offer.times.value?.length ?? 0} times to ${offer.clientIds.value?.length ?? 0} clients`),
	]);
}
