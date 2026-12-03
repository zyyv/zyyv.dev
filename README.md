# Chris

This is my personal website, built with Nuxt, Vue, UnoCSS, and Nitro SSR.

## Development

Use Node.js 26 to match CI. The project pins a Nuxt 5 nightly and its Nitro 3 version in `package.json`.

```bash
pnpm install
pnpm run dev
```

## Photos

The photo gallery and its admin live in a separate repository and deploy to
[photos.zyyv.dev](https://photos.zyyv.dev). This site only links to it.

## Post comments

Post comments use the [Posts category in GitHub Discussions](https://github.com/zyyv/zyyv.dev/discussions/categories/posts)
and the [zyyv.dev OAuth app](https://github.com/settings/applications/3366551).
Register `http://localhost:4321/auth/github` for local development and
`https://zyyv.dev/auth/github` for production as exact OAuth redirect URIs.

Set these in the ignored local `.env` file and in the production Worker secrets.

- `NUXT_GITHUB_CLIENT_SECRET` is the OAuth app’s client secret.
- `NUXT_SESSION_SECRET` is a random secret of at least 32 characters used to encrypt session cookies.
- `NUXT_GITHUB_TOKEN` is a server-side GitHub token with Discussions read and write access to
  `zyyv/zyyv.dev`. Its GitHub account needs permission to start discussions in the restricted
  Posts category. The server uses this token to read comments and create discussions.

Apply the D1 migrations before deploying. The first comment on an article creates its discussion.
Readers authorize GitHub’s `public_repo` scope and post under their own GitHub accounts.

## Checks

```bash
pnpm run lint
pnpm run typecheck
pnpm run knip
pnpm run build
```

The app uses Nuxt file-based routing and Nuxt Content for Markdown posts. The homepage profile is
stored in `app/data/user.json`.

## Activity

![Alt](https://repobeats.axiom.co/api/embed/97840bd668db10f4af44102c3bff2b93b2917fca.svg 'Repobeats analytics image')
