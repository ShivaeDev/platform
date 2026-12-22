// The services of `@shivaedev/deploy` get 75 seconds to stop, so running jobs get most of them and the client still closes in time.
export const STOP_TIMEOUT = 65_000;
