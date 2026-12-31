// The app names its push here once, below its call of definePush, so its pages know the kinds of news:
//
//   declare module "@shivaedev/push/Kind.ts" {
//     interface Register { readonly push: typeof Push }
//   }
export interface Register {
	readonly "~@shivaedev/push/Register"?: never;
}

export type KindOf<TNews> = keyof TNews & string;

type KindsOf<TPush> = TPush extends { readonly withdraw: (owner: string, kind: infer TKind extends string) => unknown } ? TKind : never;

// The name of a kind of news, for a page. Without a push it is the sentence that says what to write.
export type Kind = Register extends { readonly push: infer TPush }
	? KindsOf<TPush>
	: 'Name your push below definePush: declare module "@shivaedev/push/Kind.ts" { interface Register { readonly push: typeof Push } }';
