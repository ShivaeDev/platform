import { Schema } from "effect";
import { collection } from "@shivaedev/changes/keys.ts";

export const feedbackKeys = collection("feedback", Schema.String);
