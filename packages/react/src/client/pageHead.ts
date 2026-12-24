import type { AnyRouteMatch } from "@tanstack/react-router";
import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { SharedWords } from "#client/SharedWords.ts";

export interface PrerenderedPage {
	// An invitation that opens without a session has none, because the app itself opens at its address.
	readonly body?: string;
	readonly head: string;
	readonly kind: "invitation" | "marketing" | "signedOut";
	readonly path: string;
	// What the build draws the page's share picture from. A page that names its own og:image has none.
	readonly share?: SharedWords | undefined;
}

type Meta = NonNullable<NonNullable<AnyRouteMatch["meta"]>[number]>;

function headElement(meta: Meta, index: number): ReactElement | undefined {
	if ("title" in meta && typeof meta.title === "string") {
		return createElement("title", { key: index }, meta.title);
	}
	const attributes = Object.fromEntries(Object.entries(meta).filter((entry): entry is [string, string] => typeof entry[1] === "string"));
	return Object.keys(attributes).length === 0 ? undefined : createElement("meta", { ...attributes, key: index });
}

function attributeOf(meta: Meta, name: string): unknown {
	return Object.entries(meta).find(([key]) => key === name)?.[1];
}

function contentNamed(metas: readonly Meta[], key: "name" | "property", value: string): string | undefined {
	const content = metas.filter((meta) => attributeOf(meta, key) === value).map((meta) => attributeOf(meta, "content"));
	return content.findLast((each) => typeof each === "string");
}

export function pageHead(all: readonly (Meta | undefined)[], picture: SharedWords["picture"]): Pick<PrerenderedPage, "head" | "share"> {
	const metas = all.filter((meta) => meta !== undefined);
	const ownTitle = contentNamed(metas, "property", "og:title");
	const ownDescription = contentNamed(metas, "property", "og:description");
	const title = ownTitle ?? metas.map((meta) => attributeOf(meta, "title")).findLast((each) => typeof each === "string");
	const description = ownDescription ?? contentNamed(metas, "name", "description");
	const derived: readonly Meta[] = [
		...(ownTitle === undefined && title !== undefined ? [{ content: title, property: "og:title" }] : []),
		...(ownDescription === undefined && description !== undefined ? [{ content: description, property: "og:description" }] : []),
	];
	const elements = [...metas, ...derived].flatMap((meta, index) => headElement(meta, index) ?? []);
	return {
		head: renderToStaticMarkup(createElement("head", null, elements)).replace(/^<head>|<\/head>$/gu, ""),
		share: contentNamed(metas, "property", "og:image") === undefined ? { description, picture, title } : undefined,
	};
}
