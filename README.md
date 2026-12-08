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

## Activity

![Alt](https://repobeats.axiom.co/api/embed/97840bd668db10f4af44102c3bff2b93b2917fca.svg 'Repobeats analytics image')
