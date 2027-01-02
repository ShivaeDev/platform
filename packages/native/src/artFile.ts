import { Schema } from "effect";

export const Color = Schema.String.check(
	Schema.isPattern(/^#[\da-f]{6}$/iu, { expected: "a color written as # and six hex digits, such as #0d1117" }),
);

export const Png = Schema.String.check(
	Schema.isPattern(/^[^/\\].*\.png$/u, { expected: "the path of a PNG file from the application's folder, such as native/icon.png" }),
);
