// A page seldom knows that a list it hands over is not empty, and the schema says so beside the field when it is.
type MayBeEmpty<T> = T extends readonly [infer Each, ...(infer Each)[]] ? readonly Each[] : T;

export type Fills<All> = { readonly [K in keyof All]?: MayBeEmpty<All[K]> };
