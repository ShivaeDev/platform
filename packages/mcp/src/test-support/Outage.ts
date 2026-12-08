import { Schema } from "effect";
import { InternalServerError, ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";

export const Outage = Schema.Union([ServiceUnavailable, InternalServerError]);
