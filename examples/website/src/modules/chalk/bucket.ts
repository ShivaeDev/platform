// The rate limit: each visitor has one bucket of tokens for everything they save on the server, and it starts full. The page draws each token as a
// round piece cut into slices, and a save costs one slice. While a visitor draws a line, the browser saves it twice a second, as fast as the slices
// come back. A short line costs a whole save too, so only many short lines in quick succession empty the bucket.
export const BUCKET_TOKENS = 40;
export const BUCKET_SLICES_PER_TOKEN = 8;
export const BUCKET_SLICES_REFILLED_PER_SECOND = 2;
