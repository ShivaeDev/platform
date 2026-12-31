import type { RouteComponent } from "@tanstack/react-router";
import type { Schema } from "effect";
import type { ComponentType } from "react";
import type { ClientContract } from "@shivaedev/contract/makeClient.ts";
import type { ADMIN_INDEX } from "#adminIndex.ts";
import type { AdminDetail } from "#page.ts";

// Shown inside each error on the Errors page, for a screen that knows more about it.
export type BesideError = ComponentType<{ readonly errorId: string }>;

export type AdminScreenRoute = { readonly besideError?: BesideError; readonly component: RouteComponent } & Readonly<Record<string, unknown>>;

export interface ScreenPage {
	readonly contract: ClientContract;
	readonly detail?: AdminDetail;
	readonly path: `${typeof ADMIN_INDEX}/${string}`;
	// What the address of the page may ask for. Only routes on Effect UI read it.
	readonly search?: Schema.Struct.Fields;
	readonly title: string;
}

export type DetailBelowPage<TPage extends ScreenPage> = TPage extends { readonly detail: object }
	? { readonly detail: { readonly path: `${TPage["path"]}/${string}` } }
	: unknown;

type DetailRoutes<TPage extends ScreenPage> = TPage extends { readonly detail: object }
	? { readonly detail: AdminScreenRoute }
	: { readonly detail?: never };

export type AdminScreenRoutes<TPage extends ScreenPage> = AdminScreenRoute & DetailRoutes<TPage>;
