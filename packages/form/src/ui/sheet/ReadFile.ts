import { Effect, Schema } from "effect";
import { Command } from "effect/ui";
import { loadCode } from "@shivaedev/client/ui/loadCode.ts";
import { FieldMessage } from "#ui/sheet/FieldMessage.ts";
import { Opened, Said } from "#ui/sheet/Opened.ts";
import type { Wanted } from "#ui/sheet/readLine.ts";

const NOT_LOADED = "This part of the app didn't load. Check your connection, or load the page again.";

export const AnyWanted = Schema.declare((given): given is Wanted => typeof given === "object");

// The engine loads once somebody has a file for it, so an app without one never pays for it.
const engine = loadCode({ load: () => import("#ui/sheet/open.ts") });

export const ReadFile = Command.make(
	"form/ReadSheet",
	{ args: { file: Schema.instanceOf(File), wanted: AnyWanted }, mode: "switch" },
	({ file, wanted }) =>
		engine.pipe(
			Effect.flatMap(({ openSheet }) => openSheet(wanted, file)),
			Effect.match({
				onFailure: (error) => FieldMessage.Failed({ words: error._tag === "Unreadable" ? error.message : NOT_LOADED }),
				onSuccess: (opened) => FieldMessage.Read({ moves: true, opened }),
			}),
		),
);

export const ReadAgain = Command.make(
	"form/ReadSheetAgain",
	{ args: { opened: Opened, said: Said, wanted: AnyWanted } },
	({ opened, said, wanted }) =>
		Effect.match(engine, {
			onFailure: () => FieldMessage.Failed({ words: NOT_LOADED }),
			onSuccess: ({ openAgain }) => FieldMessage.Read({ moves: "answers" in said || "leavesOut" in said, opened: openAgain(wanted, opened, said) }),
		}),
);
