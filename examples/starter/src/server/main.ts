import { appCommands } from "@shivaedev/server/adapters/appCommands.ts";
import { Owner } from "#roles/Owner.ts";

appCommands({
	admin: Owner.name,
	app: () => import("#server/app.ts"),
	seed: () => import("#server/seed.ts"),
	web: () => import("#server/web.ts"),
});
