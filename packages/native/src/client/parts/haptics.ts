import type { PhonePart } from "#client/PhonePart.ts";
import { answerHaptics } from "#client/parts/adapters/answerHaptics.ts";

export const haptics: PhonePart<"haptics"> = { name: "haptics", start: () => answerHaptics };
