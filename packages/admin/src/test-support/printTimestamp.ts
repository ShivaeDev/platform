import process from "node:process";
import { DateTime } from "effect";
import { timestampText } from "#client/timestampText.ts";

const [instant = ""] = process.argv.slice(2);
process.stdout.write(timestampText(DateTime.makeUnsafe(instant)));
