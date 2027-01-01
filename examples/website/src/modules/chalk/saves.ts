// The rate limit: how many saves a visitor has, and how fast they come back. The page draws it as a bucket of round tokens, each cut into one slice
// for every save. While a visitor draws a line, the browser saves it twice a second, as fast as saves come back. A short line costs a whole save
// too, so only many short lines in quick succession use the limit up.
export const SAVES_IN_FULL_BUCKET = 320;
export const SAVES_PER_TOKEN = 8;
export const SAVES_REFILLED_PER_SECOND = 2;
