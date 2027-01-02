import type { Day, Days } from "@shivaedev/kit/calendar/Day.ts";
import type { CalendarOptions } from "@shivaedev/kit/calendar/field.ts";
import type { Lacking } from "@shivaedev/kit/needs.ts";
import type { Choices, Typed } from "#ui/types/Choices.ts";
import type { Value } from "#ui/types/fieldKinds.ts";
import type { Look, Looks, Sets } from "#ui/types/fieldOptions.ts";

type SaysDays =
	"Add { taken, today } after the label: the TakenDays that a query answers. Where nobody can take a day, { taken: [], today }, or only { today } where a day that is over counts too";
type SaysBoth = "Add { taken, today } for a calendar with the days that others have, or neither for the phone's own picker";

type Calendar<T, All, TToday, TTaken> = CalendarOptions<TToday, TTaken> & Look & Sets<T, All>;
// Two signatures of one and of two arguments, so an error still names the right one. An optional argument would let in a query that has not answered.
export interface DaysField<T, All, TPiece> {
	(label: SaysDays): TPiece;
	<TToday = never, TTaken = never>(label: Lacking<TToday, SaysDays>, calendar: Calendar<T, All, TToday, TTaken>): TPiece;
}
// One day is the phone's own picker, and a calendar where the page says which days are taken.
export interface DayField<T, All, TPiece> {
	(label: string): TPiece;
	<TToday = never, TTaken = never>(
		label: [TToday | TTaken] extends [never] ? string : Lacking<TToday, SaysBoth, Lacking<TTaken, SaysBoth>>,
		given: [TToday | TTaken] extends [never] ? Typed<T, All> : Calendar<T, All, TToday, TTaken>,
	): TPiece;
	(label: string, choices: Choices<T>, more: Look & Looks<T> & Sets<T, All>): TPiece;
}
export type IsDays<T> = [Value<T>] extends [Days] ? true : false;
export type IsDay<T> = [Value<T>] extends [Day] ? true : false;
