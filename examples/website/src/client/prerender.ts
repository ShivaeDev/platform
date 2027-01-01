import { prerenderApp } from "@shivaedev/client/ui/prerenderApp.ts";
import { app } from "#client/app.ts";

// `vite build` runs this and writes the home page as finished HTML, so that visitors can read it before its script has loaded.
export const prerender = prerenderApp(app);
