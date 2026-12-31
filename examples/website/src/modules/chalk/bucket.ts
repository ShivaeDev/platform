// One bucket of tokens for each visitor, whatever they do. A save eats one slice of a token. A line saves twice a second, so somebody who draws or
// rubs at ease never empties it.
export const BUCKET_TOKENS = 40;
export const BUCKET_SLICES = 8;
export const BUCKET_SLICES_PER_SECOND = 2;
