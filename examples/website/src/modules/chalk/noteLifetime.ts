// Chalk stays on the page for 15 minutes. Then a background job, the janitor, removes it: a text by its age, and a line piece by piece in the order in
// which it was drawn.
export const NOTE_LIFETIME_SECONDS = 900;

// The janitor can come a little late, so this is when chalk is certainly gone.
export const LONGEST_NOTE_LIFETIME_SECONDS = 960;
