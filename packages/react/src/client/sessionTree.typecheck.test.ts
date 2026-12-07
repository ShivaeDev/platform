import type { RouteIds } from "@tanstack/react-router";
import { expectTypeOf } from "vitest";
import { clientApp } from "#client/app.ts";
import type { SessionRouter, SessionRouting } from "#client/sessionRouter.ts";
import { fileRoutings } from "#test/session-app/fileRoutings.tsx";
import { notesModule } from "#test/session-app/modules.tsx";

const app = clientApp([notesModule]);
type FileTree = (typeof fileRoutings)["its file routes"]["routeTree"];

type Paths = RouteIds<SessionRouter<typeof app, FileTree>["routeTree"]>;

expectTypeOf<"/journal">().toExtend<Paths>();
expectTypeOf<"/ledger">().toExtend<Paths>();
expectTypeOf<"/notes">().toExtend<Paths>();
expectTypeOf<"/nowhere">().not.toExtend<Paths>();
expectTypeOf<"/journal">().not.toExtend<RouteIds<SessionRouter<typeof app>["routeTree"]>>();

export const routings: readonly SessionRouting[] = [
	{ hidden: true },
	{ routeTree: fileRoutings["its file routes"].routeTree },
	// @ts-expect-error A file tree's root carries its own notFound.
	{ notFound: () => null, routeTree: fileRoutings["its file routes"].routeTree },
	// @ts-expect-error A file tree's root carries its own hidden.
	{ hidden: true, routeTree: fileRoutings["its file routes"].routeTree },
];
