import { Effect, Schema } from "effect";
import { TimeOfDay } from "#accountDays.ts";
import { DayStart } from "#server/account-preferences/DayStart.ts";

export const initialize = Effect.flatMap(DayStart, Schema.decodeUnknownEffect(TimeOfDay));
