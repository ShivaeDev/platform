import { Schema } from "effect";

// What Google's consent page sends back through the person's browser. It has no code when they declined.
export const CalendarAnswer = Schema.Struct({ code: Schema.optionalKey(Schema.String), state: Schema.String });
export type CalendarAnswer = typeof CalendarAnswer.Type;
