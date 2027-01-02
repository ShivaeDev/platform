import { DateTime, Equal, Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { Calendar } from "effect/ui/kit";
import { calendarHead } from "#calendar/head.ts";
import { midnight } from "#calendar/midnight.ts";
import { monthToShow } from "#calendar/monthToShow.ts";
import { dayNotes } from "#calendar/notesOn.ts";
import { Pressed, press, reach, standing } from "#calendar/press.ts";
import { saying } from "#calendar/saying.ts";
import { sharesDay } from "#calendar/span.ts";
import { calendarTable } from "#calendar/table.ts";
import { takenAround } from "#calendar/takenAround.ts";

const SpanOfDays = Schema.Struct({ from: Schema.String, to: Schema.String });

const Message = UiSchema.TaggedEnum({
	Given: {},
	Pointed: { day: Schema.String },
	Pressed: { day: Schema.String },
	Turned: { month: Schema.String },
});

// Keeps the month that it shows, what the last press did and picked, and the day somebody points at. What is picked belongs to the page.
// Effect's RangeCalendar keeps its first day to itself: it tells nobody of the first press, and a page that empties the field cannot take it back.
export const Grid = Html.component({
	events: UiSchema.TaggedEnum({ Picked: { days: SpanOfDays } }),
	message: Message,
	model: Schema.Struct({ month: Schema.String, picked: Schema.NullOr(SpanOfDays), pointed: Schema.NullOr(Schema.String), pressed: Pressed }),
	name: "DaysPicker",
	props: Schema.Struct({
		id: Schema.String,
		min: Schema.UndefinedOr(Schema.String),
		own: Schema.Array(SpanOfDays),
		several: Schema.Boolean,
		taken: Schema.Array(SpanOfDays),
		today: Schema.String,
		value: Schema.NullOr(SpanOfDays),
	}),
	restore: false,
}).make({
	init: ({ props }) => ({ month: monthToShow(props), picked: null, pointed: null, pressed: Pressed.Nothing() }),
	// Days that did not come from a press, such as those of a draft or of somebody else, are shown in their own month.
	// After a press the month stays, or the next press would hit another day than the one that was there.
	onPropsChange: ({ value }, previous) => (value === null || Equal.equals(value, previous.value) ? undefined : Message.Given()),
	update: {
		Given: ($) => {
			const { value } = $.props;
			const shown = { from: $.model.month, to: DateTime.formatIsoDateUtc(DateTime.endOf(midnight($.model.month), "month")) };
			return value === null || Equal.equals(value, $.model.picked) || sharesDay(value, shown) ? $.model : $.evolve({ month: monthToShow($.props) });
		},
		Pointed: ($, { day }) => $.evolve({ pointed: day }),
		Pressed: ($, { day }) => {
			const { days, pressed } = press($.model.pressed, day, $.props);
			const next = { pointed: null, pressed };
			return days === null ? $.evolve(next) : $.evolve({ ...next, picked: days }).emit({ _tag: "Picked", days });
		},
		Turned: ($, { month }) => $.evolve({ month }),
	},
	view: (h, { month, pointed, pressed }) => {
		const { id, min, several, today, value } = h.props;
		const now = standing(pressed, h.props);
		const { isWrong, words } = saying({ ...now, pressed, several, value });
		return Calendar(h, {
			onEmit: {
				Picked: ({ date }) => Message.Pressed({ day: DateTime.formatIsoDateUtc(date) }),
				RequestedMonth: ({ month: to }) => Message.Turned({ month: DateTime.formatIsoDateUtc(to) }),
			},
			props: {
				min: min === undefined ? undefined : midnight(min),
				month: midnight(month),
				today: midnight(today),
				unavailable: takenAround(month, now.taken),
				value: value && midnight(value.from),
			},
			view: (calendar) =>
				calendar.root(h.div.class("kit-calendar")).children(
					calendarHead(h, calendar, min !== undefined && month <= min),
					calendarTable(h, calendar, {
						id,
						onPoint: now.start === null ? undefined : (day) => Message.Pointed({ day }),
						reached: reach(now, pointed),
						several,
						taken: now.taken,
						value,
					}),
					h.p
						.class(isWrong ? "kit-error" : "kit-hint")
						.attrs({ id: `${id}-status`, role: "status" })
						.children(words),
					...dayNotes(h, id),
				),
		});
	},
});
