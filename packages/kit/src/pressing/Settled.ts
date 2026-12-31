// What the options of a control need, for its return type. The place where it is drawn does not change it, and unlike a `NoInfer` around
// several objects it can still be taken apart, which is how a page finds out what its parts need.
export type Settled<R> = [R][R extends unknown ? 0 : never];
