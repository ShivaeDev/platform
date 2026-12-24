import { BadRequest } from "@shivaedev/errors/taxonomy.ts";

export const unreadablePhoto = new BadRequest({ message: "That photo could not be read. Try another one." });
