import { Layer } from "effect";
import { CalendarConnections } from "#server/CalendarConnections.ts";
import { CalendarSignIns } from "#server/CalendarSignIns.ts";
import { Calendar } from "#server/calendar/service.ts";

export const calendarLayer = Calendar.layer.pipe(Layer.provide(CalendarConnections.layer), Layer.provideMerge(CalendarSignIns.layer));
