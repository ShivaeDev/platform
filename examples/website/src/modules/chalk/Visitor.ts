import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { AuthenticatedUser } from "@shivaedev/identity/middleware.ts";
import { visitorWire } from "#generated/modules/chalk/Visitor.ts";
import { ChangeLook } from "#modules/chalk/server/ChangeLook.ts";
import { DrawLines } from "#modules/chalk/server/DrawLines.ts";
import { OwnCreature } from "#modules/chalk/server/OwnCreature.ts";
import { PlantFlower } from "#modules/chalk/server/PlantFlower.ts";
import { Wipe } from "#modules/chalk/server/Wipe.ts";
import { WriteText } from "#modules/chalk/server/WriteText.ts";

// Everything that one visitor may do on the chalkboard: draw, write, wipe, plant a flower and dress their creature. It needs an account, and a guest
// account counts. The browser calls these as `visitor.drawLines` and so on. `visitorWire` is their contract, generated from this file.
export const Visitor = defineModule({
	middleware: AuthenticatedUser,
	name: "visitor",
	operations: [DrawLines, ChangeLook, OwnCreature, PlantFlower, Wipe, WriteText],
	wire: visitorWire,
});
