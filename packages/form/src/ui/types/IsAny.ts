// `any` fits every other question about a type, so a field of `Schema.Any` is asked for this one first. So are the fields of `form` itself, which
// takes any command.
export type IsAny<T> = 0 extends 1 & T ? true : false;
