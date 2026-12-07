# Chris

This is my personal website, built with Nuxt, Vue, UnoCSS, and Nitro SSR.

## Development

Use Node.js 26 to match CI. The project pins a Nuxt 5 nightly and its Nitro 3 version in `package.json`.

```bash
pnpm install
pnpm run dev
```

## Checks

```bash
pnpm run lint
pnpm run typecheck
pnpm run knip
pnpm run build
```

The app uses Nuxt file-based routing and Nuxt Content for Markdown posts. The homepage profile is
stored in `app/data/user.json`.

## Post comments

1. Register a public [GitHub App](https://github.com/settings/apps/new) so readers can authorize it. Set the callback URL to `https://zyyv.dev/auth/github` and keep expiring user tokens enabled. Add `http://localhost:4321/auth/github` for local sign-in.
2. Set **Repository permissions → Discussions** to **Read and write** and keep GitHub's required **Metadata** permission read-only. Disable webhooks and install the app on **Only select repositories → `zyyv/zyyv.dev`**. Readers can authorize the app when signing in.
3. Configure `NUXT_GITHUB_APP_CLIENT_ID` and `NUXT_GITHUB_APP_CLIENT_SECRET` in the Worker environment or in `.env` for local development. The server still uses `NUXT_GITHUB_TOKEN` to read and create article discussions and `NUXT_SESSION_SECRET` to seal comment sessions.

## Activity

![Alt](https://repobeats.axiom.co/api/embed/97840bd668db10f4af44102c3bff2b93b2917fca.svg 'Repobeats analytics image')
