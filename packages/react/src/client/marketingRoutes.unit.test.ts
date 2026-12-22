import { createRootRoute, createRoute } from "@tanstack/react-router";
import { expect, it } from "vitest";
import { homeRoutes, pathOf } from "#client/marketingRoutes.ts";

const root = createRootRoute();
const marketing = createRoute({ getParentRoute: () => root, path: "/", staticData: { marketing: true } });
const notes = createRoute({ getParentRoute: () => root, path: "/notes" });
const own = createRoute({ getParentRoute: () => root, path: "/" });
const layout = createRoute({ getParentRoute: () => root, id: "members" });
const below = layout.addChildren([createRoute({ getParentRoute: () => layout, path: "/" })]);
const fallback = createRoute({ getParentRoute: () => root, path: "/" });

it.each([
	["her module's home", [marketing, own, notes], [], [own, notes], [notes, marketing]],
	["her module's home inside a layout", [marketing, below, notes], [], [below, notes], [below, notes, marketing]],
	["the home the app names", [marketing, notes], [fallback], [notes, fallback], [notes, marketing]],
	["the marketing home when there is no other", [marketing, notes], [], [notes, marketing], [notes, marketing]],
	["the app's home when nothing is marketed", [own, notes], [], [own, notes], [own, notes]],
])("a signed-in person has at / %s, and a visitor the marketing home if there is one", (_, routes, home, signedIn, signedOut) => {
	expect(homeRoutes(routes, () => home, true)).toStrictEqual(signedIn);
	expect(homeRoutes(routes, () => home, false)).toStrictEqual(signedOut);
	expect(signedOut.filter((route) => pathOf(route) === "/").length).toBeLessThan(2);
});
