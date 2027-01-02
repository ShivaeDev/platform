import type { Brand } from "effect";

export type BrandOf<T> = [T] extends [never] ? never : NonNullable<T> extends Brand.Brand<infer K> ? K : never;
