// This package runs from its TypeScript files only in its own repository, where an application's other packages have to come from source too.
export const SOURCE_CONDITIONS: readonly string[] = import.meta.url.endsWith(".ts") ? ["@shivaedev/source"] : [];
