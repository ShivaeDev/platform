import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { MaybeAuthenticated } from "@shivaedev/identity/middleware.ts";
import { boardWire } from "#generated/modules/chalk/Board.ts";
import { BlockRange } from "#modules/chalk/server/BlockRange.ts";
import { LastDay } from "#modules/chalk/server/LastDay.ts";
import { LinesBeingDrawn } from "#modules/chalk/server/LinesBeingDrawn.ts";
import { NewestFlowers } from "#modules/chalk/server/NewestFlowers.ts";
import { Notes } from "#modules/chalk/server/Notes.ts";
import { PeopleOnline } from "#modules/chalk/server/PeopleOnline.ts";
import { WiperPaths } from "#modules/chalk/server/WiperPaths.ts";

// Everything that anyone may read of the chalkboard, signed in or not. The website is one page that visitors draw on together in chalk, and the
// browser calls these queries as `board.notes` and so on. `boardWire` is their contract, generated from this file, so the browser loads no server
// code.
export const Board = defineModule({
	middleware: MaybeAuthenticated,
	name: "board",
	operations: [NewestFlowers, BlockRange, LinesBeingDrawn, PeopleOnline, WiperPaths, Notes, LastDay],
	wire: boardWire,
});
