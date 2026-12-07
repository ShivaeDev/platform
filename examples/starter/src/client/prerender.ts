import { prerenderPages } from "@shivaedev/react/client/prerender.ts";
import { makeAuth } from "#client/adapters/auth.ts";
import { routing } from "#client/routing.tsx";
import { modules } from "#generated/client/modules.ts";

// The build renders the marketing routes without a session, so the auth client only has to exist; it is never called.
export const prerender = prerenderPages(modules, { ...routing, auth: makeAuth({ baseUrl: "http://localhost" }).actions });
