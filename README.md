# zyyv.dev workspace

Chris' personal website and photography archive, built with Nuxt, Vue, UnoCSS, and Nitro SSR.

| App        | Directory                                | Domain                                     | Dev port |
| ---------- | ---------------------------------------- | ------------------------------------------ | -------- |
| `zyyv.dev` | [`packages/zyyv.dev`](packages/zyyv.dev) | [zyyv.dev](https://zyyv.dev)               | 4321     |
| `photos`   | [`packages/photos`](packages/photos)     | [photos.zyyv.dev](https://photos.zyyv.dev) | 4322     |

## Development

Use Node.js 26. Install once from the repository root. Shared dependency versions, including the
Nuxt 5 nightly and Nitro 3, are defined in the catalog in `pnpm-workspace.yaml`. Both apps use
the root `pnpm-lock.yaml`.

```bash
pnpm install --frozen-lockfile
```

Run `pnpm dev` to start both apps. The header links between `http://localhost:4321` and
`http://localhost:4322`. To start just one app, run `pnpm --filter zyyv.dev dev` or
`pnpm dev:photos`. Each app reads its own `.env` from its package directory. Git ignores these
files. To set up local variables, copy the template for each app you want to configure.

```bash
cp -n packages/zyyv.dev/.env.example packages/zyyv.dev/.env
cp -n packages/photos/.env.example packages/photos/.env
```

Both apps extend the [`@zyyv/ui` Nuxt layer](packages/ui), which owns the site header and frame,
background textures, theme toggle, and shared fonts.

## Checks

```bash
pnpm run lint
pnpm run typecheck
pnpm run knip
pnpm run build
```

Run linting and formatting from the workspace root. `pnpm lint:fix` applies lint and format fixes,
and `pnpm format` formats all workspace files. To limit the dependency audit to one app, pass
`--workspace packages/photos` or `--workspace packages/zyyv.dev` to `pnpm knip`. Builds and type checks
can target one app with `pnpm --filter photos run build` or `pnpm --filter zyyv.dev run typecheck`.

The blog's profile lives in `packages/zyyv.dev/app/data/user.json`. See the
[Photos README](packages/photos/README.md) for local environment and storage configuration.

## Runtime environment variables

In Cloudflare, set these on the **Production** tab of **Settings → Variables and Secrets** for
the corresponding Worker. The local `.env` files provide the same settings for Nuxt development.

| Worker     | Variable                        | Purpose                                              |
| ---------- | ------------------------------- | ---------------------------------------------------- |
| `zyyv-dev` | `NUXT_GITHUB_TOKEN`             | Secret. Reads and creates article discussions.       |
| `zyyv-dev` | `NUXT_GITHUB_APP_CLIENT_ID`     | GitHub App client ID for comment sign-in.            |
| `zyyv-dev` | `NUXT_GITHUB_APP_CLIENT_SECRET` | Secret. Exchanges GitHub authorization codes.        |
| `zyyv-dev` | `NUXT_SESSION_SECRET`           | Secret. Seals comment sessions (32+ characters).     |
| `photos`   | `NUXT_PUBLIC_MAPBOX_TOKEN`      | Public `pk.` token for the map view.                 |
| `photos`   | `NUXT_ADMIN_PASSWORD`           | Secret. Signs in to the photo admin.                 |
| `photos`   | `NUXT_SESSION_SECRET`           | Secret. Signs photo admin sessions (32+ characters). |

Use a different session secret for each Worker. For Photos development, `NUXT_DEV_API_ORIGIN`
optionally overrides the default API proxy target of `https://photos.zyyv.dev`.

## Cloudflare deployment

Connect both existing Workers to `zyyv/zyyv.dev` on `main` in **Settings → Build**. Each app's
`wrangler.jsonc` defines the Worker, custom domain, and runtime bindings.

| Worker     | Root directory      | Build command                                      | Deploy command    | Included watch paths                                                                            |
| ---------- | ------------------- | -------------------------------------------------- | ----------------- | ----------------------------------------------------------------------------------------------- |
| `zyyv-dev` | `packages/zyyv.dev` | `pnpm install --frozen-lockfile && pnpm run build` | `pnpm run deploy` | `packages/zyyv.dev/*`, `packages/ui/*`, `package.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml` |
| `photos`   | `packages/photos`   | `pnpm install --frozen-lockfile && pnpm run build` | `pnpm run deploy` | `packages/photos/*`, `packages/ui/*`, `package.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml`   |

Set the build variables `NODE_VERSION=26` and `SKIP_DEPENDENCY_INSTALL=true` on both Workers.
The build command installs from the shared workspace lockfile. The deploy command preserves
runtime variables configured in the Cloudflare dashboard. Both Workers use the existing D1
database and each continues to own the migrations in its app directory.

For a manual deployment, run the app's build before its deploy script from the workspace root.
The following commands deploy Photos.

```bash
pnpm --filter photos run build
pnpm --filter photos run deploy
```

[Cloudflare Workers monorepo setup](https://developers.cloudflare.com/workers/ci-cd/builds/advanced-setups/#monorepos)

## Activity

![Alt](https://repobeats.axiom.co/api/embed/97840bd668db10f4af44102c3bff2b93b2917fca.svg 'Repobeats analytics image')
