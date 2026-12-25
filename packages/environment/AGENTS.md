# @shivaedev/environment

One answer for every package and app to "is this process a deployment?". Before it existed, each package read `NODE_ENV` its own way, one took a forgotten value for development, and a deployment printed live sign-in links to its log.

So the safe side wins over everything: only `development` and `test` are development. One shared reading wins over a package's own variant; Quality keeps other modules from reading `NODE_ENV` and `PUBLIC_URL`, so extend this package instead.
