import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { MaybeAuthenticated } from "@shivaedev/identity/middleware.ts";
import { boardWire } from "#generated/modules/chalk/Board.ts";
import { Blocks } from "#modules/chalk/server/Blocks.ts";
import { Growing } from "#modules/chalk/server/Growing.ts";
import { Here } from "#modules/chalk/server/Here.ts";
import { Rubs } from "#modules/chalk/server/Rubs.ts";
import { Shown } from "#modules/chalk/server/Shown.ts";
import { Source } from "#modules/chalk/server/Source.ts";
import { Today } from "#modules/chalk/server/Today.ts";

export const Board = defineModule({
	middleware: MaybeAuthenticated,
	name: "board",
	operations: [Blocks, Growing, Here, Rubs, Shown, Source, Today],
	wire: boardWire,
});
