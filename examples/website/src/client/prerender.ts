import { prerenderApp } from "@shivaedev/client/ui/prerenderApp.ts";
import { app } from "#client/app.ts";

export const prerender = prerenderApp(app);
