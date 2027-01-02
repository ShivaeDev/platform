export interface OperationsStale<TFix extends string, TOperations extends string> {
	readonly fix: TFix;
	readonly operations: TOperations;
}

type Several<T, TEach = T> = TEach extends unknown ? ([T] extends [TEach] ? never : true) : never;

// The compiler prints several problems as the name of their type and cuts off what to do, so together they are only named.
export type OneProblem<TStale extends { readonly operation: string }, TFix extends string> = [Several<TStale>] extends [never]
	? TStale
	: OperationsStale<TFix, TStale["operation"]>;
