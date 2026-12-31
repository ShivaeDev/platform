import { Route, Router } from "effect/ui";
import { accountRoutes } from "@shivaedev/account/accountRoutes.ts";
import { routes } from "#generated/client/routes.ts";

export const AppRoute = Router.navigable(Route.union({ ...accountRoutes, ...routes }));
