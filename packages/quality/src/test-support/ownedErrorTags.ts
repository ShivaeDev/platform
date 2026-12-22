import { readFileSync } from "node:fs";
import * as taxonomy from "@shivaedev/errors/taxonomy.ts";

const PLUGIN = new URL("../../biome/plugins/one-owner.grit", import.meta.url);

const LISTED = /(?<=\$tag <: r"\[\\"'\]\(\?:)[\w|]+/u;

export const ownedTags: readonly string[] = Object.keys(taxonomy)
	.filter((name) => /^[A-Z]/u.test(name))
	.toSorted();

export function listedTags(): readonly string[] {
	const listed = LISTED.exec(readFileSync(PLUGIN, "utf8"));
	if (listed === null) {
		throw new Error("one-owner.grit no longer lists the tags of @shivaedev/errors in one $tag pattern");
	}
	return listed[0].split("|");
}
