import { expectTypeOf } from "vitest";
import type { AppModule } from "@shivaedev/server/AppModule.ts";
import type { REGISTRATION_PARTS } from "#registrations.ts";

type TellsTheFormsApart = "group" | "handlers" | "module" | "name";

expectTypeOf<(typeof REGISTRATION_PARTS)[number]>().toEqualTypeOf<Exclude<keyof AppModule, TellsTheFormsApart>>();
