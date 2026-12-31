// One bucket of tokens for each visitor, whatever they do. A save eats one slice of a token. A long line saves twice a second, so only many short
// strokes empty it.
export const BUCKET_TOKENS = 40;
export const BUCKET_SLICES = 8;
export const BUCKET_SLICES_PER_SECOND = 2;
