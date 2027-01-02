import { type Effect, Schema, type SchemaAST } from "effect";
import type { Unique } from "#ui/schema/checks.ts";

export const Values = Schema.Record(Schema.String, Schema.Unknown);
export type Values = typeof Values.Type;

export type Read = (draft: unknown) => { readonly value: unknown } | { readonly wrong: string };
export type Group = readonly (readonly [name: string, plan: Plan])[];

export interface Common {
	readonly nullable: boolean;
	readonly optional: boolean;
	readonly start: Effect.Effect<unknown, unknown> | undefined;
}

export interface TextPlan {
	readonly attrs: Readonly<Record<string, string>>;
	readonly kind: "secret" | "text";
	readonly long: boolean;
	readonly read: Read;
	readonly unit: string | undefined;
}

export interface CasesPlan {
	readonly cases: ReadonlyMap<string, Group>;
	readonly kind: "cases";
	readonly read: Read;
	readonly tag: string;
}

export interface ListPlan {
	readonly item: TextPlan;
	readonly kind: "list";
	readonly most: number;
	readonly read: Read;
}

export interface RowsPlan {
	readonly accepts: (rows: unknown) => Readonly<Record<string, string>>;
	readonly ast: SchemaAST.AST;
	readonly kind: "rows";
	readonly least: number;
	readonly most: number;
	readonly read: Read;
	readonly row: Row;
	readonly table: Table | undefined;
	readonly unique: readonly Unique[];
}

type Row = Common & (CasesPlan | GroupPlan);

export interface Table {
	readonly keyOf: (name: string) => unknown;
	// The row of a key that the page names. It stands there also while the table has nothing for it, so its value may be left out. A list says
	// by itself that there is nothing.
	readonly named: Row;
}

export interface PickPlan {
	readonly ast: SchemaAST.AST;
	readonly choices: readonly unknown[];
	readonly kind: "choice" | "many";
	readonly read: Read;
}

export interface MomentPlan {
	readonly ast: SchemaAST.AST;
	readonly kind: "moment";
	readonly read: Read;
	readonly utc: boolean;
}

export interface DaysPlan {
	// Two days in any length, also one that a check of the command refuses, because that one is still hers to repair.
	readonly isSpan: (draft: unknown) => boolean;
	readonly kind: "days";
	readonly read: Read;
}

export interface WholePlan {
	readonly ast: SchemaAST.AST;
	readonly kind: "flag" | "own";
	readonly read: Read;
}

interface GroupPlan {
	readonly fields: Group;
	readonly kind: "group";
}

interface ConstantPlan {
	readonly kind: "constant";
	readonly value: unknown;
}

export type Plan = Common & (CasesPlan | ConstantPlan | DaysPlan | GroupPlan | ListPlan | MomentPlan | PickPlan | RowsPlan | TextPlan | WholePlan);

export type Kind = Plan extends infer P ? (P extends Plan ? Omit<P, keyof Common> : never) : never;
