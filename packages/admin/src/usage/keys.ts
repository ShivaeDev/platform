import { Schema } from "effect";
import { collection } from "@shivaedev/changes/keys.ts";

export const usageKeys = collection("admin.usage", Schema.String);
