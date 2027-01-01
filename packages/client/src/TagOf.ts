export type TagOf<E> = E extends { readonly _tag: infer TTag extends string } ? TTag : never;
