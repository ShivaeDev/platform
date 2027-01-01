import { Context } from "effect";
import type { TimeOfDay } from "#accountDays.ts";

export const DayStart = Context.Reference<TimeOfDay>("@shivaedev/identity/DayStart", { defaultValue: () => "00:00" });
