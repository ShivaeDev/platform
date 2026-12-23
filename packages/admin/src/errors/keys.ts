import { Schema } from "effect";
import { collection } from "@shivaedev/changes/keys.ts";

export const errorKeys = collection("admin.errors", Schema.String);
