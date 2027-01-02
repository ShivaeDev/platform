import { type Effect, Schema, type SchemaAST } from "effect";

export const Values = Schema.Record(Schema.String, Schema.Unknown);
export type Values = typeof Values.Type;

export type Read = (draft: unknown) => { readonly value: unknown } | { readonly wrong: string };
export type Group = readonly (readonly [name: string, plan: Plan])[];

export interface Common {
	readonly brand?: string;
	// What the schema holds and by which control it is picked, such as "PhotoId by photoPicker".
	readonly byControl?: string | undefined;
	readonly description?: string | undefined;
	readonly nullable: boolean;
	readonly optional: boolean;
	readonly start: Effect.Effect<unknown, unknown> | undefined;
	readonly title?: string | undefined;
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
	readonly titles: ReadonlyMap<unknown, string>;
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
	readonly row: Common & (CasesPlan | GroupPlan);
}

export interface PickPlan {
	readonly ast: SchemaAST.AST;
	readonly choices: readonly unknown[];
	readonly kind: "choice" | "many";
	readonly read: Read;
	readonly titles: ReadonlyMap<unknown, string>;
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
