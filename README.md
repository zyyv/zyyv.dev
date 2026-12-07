# zyyv.dev workspace

Chris' personal website and photography archive, built with Nuxt, Vue, UnoCSS, and Nitro SSR.

| App        | Directory                        | Domain                                     | Dev port |
| ---------- | -------------------------------- | ------------------------------------------ | -------- |
| `zyyv.dev` | [`apps/zyyv.dev`](apps/zyyv.dev) | [zyyv.dev](https://zyyv.dev)               | 4321     |
| `photos`   | [`apps/photos`](apps/photos)     | [photos.zyyv.dev](https://photos.zyyv.dev) | 4322     |

## Development

Use Node.js 26. Install once from the repository root. Shared dependency versions, including the
Nuxt 5 nightly and Nitro 3, are defined in the catalog in `pnpm-workspace.yaml`. Both apps use
the root `pnpm-lock.yaml`.

```bash
pnpm install --frozen-lockfile
```

Run `pnpm dev` for the blog and `pnpm dev:photos` for the gallery. Use separate terminals to run
both at once. Place each app's local `.env` in its app directory.

## Checks

```bash
pnpm run lint
pnpm run typecheck
pnpm run knip
pnpm run build
```

Run linting and formatting from the workspace root. `pnpm lint:fix` applies lint and format fixes,
and `pnpm format` formats all workspace files. To limit the dependency audit to one app, pass
`--workspace apps/photos` or `--workspace apps/zyyv.dev` to `pnpm knip`. Builds and type checks
can target one app with `pnpm --filter photos run build` or `pnpm --filter zyyv.dev run typecheck`.

The blog's profile lives in `apps/zyyv.dev/app/data/user.json`. See the
[Photos README](apps/photos/README.md) for local environment and storage configuration.

## Cloudflare deployment

Connect both existing Workers to `zyyv/zyyv.dev` on `main` in **Settings → Build**. Each app's
`wrangler.jsonc` defines the Worker, custom domain, and runtime bindings.

| Worker     | Root directory  | Build command                                      | Deploy command    | Included watch paths                                                       |
| ---------- | --------------- | -------------------------------------------------- | ----------------- | -------------------------------------------------------------------------- |
| `zyyv-dev` | `apps/zyyv.dev` | `pnpm install --frozen-lockfile && pnpm run build` | `pnpm run deploy` | `apps/zyyv.dev/*`, `package.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml` |
| `photos`   | `apps/photos`   | `pnpm install --frozen-lockfile && pnpm run build` | `pnpm run deploy` | `apps/photos/*`, `package.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml`   |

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
