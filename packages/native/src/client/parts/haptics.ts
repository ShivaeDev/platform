import type { PhonePart } from "#client/PhonePart.ts";
import { impactOnTap } from "#client/parts/adapters/impactOnTap.ts";

export const haptics: PhonePart<"haptics"> = { name: "haptics", start: () => impactOnTap };
