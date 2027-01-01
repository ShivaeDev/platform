# @shivaedev/environment

One answer for every package and app to "is this process a deployment?". A package that reads `NODE_ENV` its own way may take a forgotten value for development, and then a deployment prints live sign-in links to its log.

So the safe side wins over everything: only `development` and `test` are development. One shared reading wins over a package's own variant; Quality keeps other modules from reading `NODE_ENV` and `PUBLIC_URL`, so extend this package instead.
