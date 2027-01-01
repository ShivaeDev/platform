import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { AuthenticatedUser } from "@shivaedev/identity/middleware.ts";
import { visitorWire } from "#generated/modules/chalk/Visitor.ts";
import { Draw } from "#modules/chalk/server/Draw.ts";
import { Dress } from "#modules/chalk/server/Dress.ts";
import { Mine } from "#modules/chalk/server/Mine.ts";
import { Plant } from "#modules/chalk/server/Plant.ts";
import { Wipe } from "#modules/chalk/server/Wipe.ts";
import { Write } from "#modules/chalk/server/Write.ts";

export const Visitor = defineModule({
	middleware: AuthenticatedUser,
	name: "visitor",
	operations: [Draw, Dress, Mine, Plant, Wipe, Write],
	wire: visitorWire,
});
