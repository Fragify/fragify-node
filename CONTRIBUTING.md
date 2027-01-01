# Contributing

Thank you for your help. For a larger change, please open an issue first, so that we agree on the idea before you do the work.

## Set up

You need Node.js 22.13 or later. The package itself runs from 20.3.

```bash
git clone https://github.com/Fragify/fragify-node.git
cd fragify-node
npm ci
npm run check
```

`npm run check` builds the package and runs everything: format, lint, types, tests, and an installation from the packed file. The tests use an imitation of the API in `tests/support`, so they need no key and no network. Please never test with a real key.

## Where things are

| Place             | What is there                                                |
| ----------------- | ------------------------------------------------------------ |
| `src/resources/`  | One class for each part of the API                           |
| `src/http.ts`     | Requests, retries and time limits                            |
| `src/types.ts`    | What the API answers                                         |
| `src/webhooks.ts` | Signatures of webhooks                                       |
| `tests/support/`  | The imitation of the API                                     |
| `examples/`       | Complete programs. The tests run them, too                   |
| `README*.md`      | The tests run the code in them. Both languages have the same |

## Rules

- **Money comes first.** No change may make it possible that a purchase is sent twice under two references, costs more than the limit that was given, or that an amount is rounded.
- The [documentation of the API](https://fragify.dev/docs/en/) decides what is supported. The package adds nothing that the API does not promise.
- No dependencies at run time.
- What the API adds later must not break the package. So unknown fields, products and codes are no errors.
- The Node.js and the [Python](https://github.com/Fragify/fragify-python) package have the same methods and words. Say so in the pull request when both need the change.
- Messages of commits follow [Conventional Commits](https://www.conventionalcommits.org/), such as `fix: keep the reference when a request is sent again`.

## Releases

For maintainers:

1. Write the new version into `package.json` with `npm version --no-git-tag-version minor`, into `src/version.ts`, and with its date into `CHANGELOG.md`. Merge that into `main`.
2. Make a release on GitHub with the tag `v1.1.0`, the same number. This starts the workflow `release.yml`. A push to `main` never publishes anything.
3. Approve the job for the environment `npm`.
4. The package now waits on npm. Look at it and approve it on npmjs.com, or with `npm stage approve`, with two-factor authentication.

A version on npm can never be replaced. If something is wrong, publish a new one.
