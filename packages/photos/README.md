# Photos

Chris' photography archive, built with Nuxt 5 (nightly), Vue, UnoCSS and Nitro, deployed to
Cloudflare Workers with D1 (metadata) and R2 (originals, compressed previews, thumbnails).

The public gallery lives at https://photos.zyyv.dev. The admin archive is at `/admin`.

## Development

Use Node.js 26 to match CI. The workspace catalog pins the Nuxt 5 nightly and Nitro 3 versions.
From the repository root, run the following commands.

```bash
pnpm install --frozen-lockfile
pnpm dev:photos
```

Open `http://localhost:4322`. Use `pnpm dev` from the workspace root to start the blog and gallery
together. Local development proxies photo, asset, reaction, and admin API requests to the Photos
Worker at `https://photos.zyyv.dev`. If the custom domain is unavailable, set
`NUXT_DEV_API_ORIGIN` to the origin of a reachable Photos Worker with D1 and R2 bindings.
The local gallery opens even if the API is unavailable and shows an error with a retry button.

### Environment variables

Copy `.env.example` to `.env` in this directory for Nuxt development. Set the production values
on the `photos` Worker under **Settings → Variables and Secrets → Production**.

| Variable                   | Where                | Purpose                                                              |
| -------------------------- | -------------------- | -------------------------------------------------------------------- |
| `NUXT_ADMIN_PASSWORD`      | Production secret    | Password for `/admin`.                                               |
| `NUXT_SESSION_SECRET`      | Production secret    | Photos-only HMAC secret for the admin cookie (32+ characters).       |
| `NUXT_PUBLIC_MAPBOX_TOKEN` | Local and production | Public Mapbox `pk.` token required for the map view.                 |
| `NUXT_DEV_API_ORIGIN`      | Local, optional      | Origin for the dev API proxy. Defaults to `https://photos.zyyv.dev`. |

For URL-restricted Mapbox tokens, allow `https://photos.zyyv.dev` in production and use a token
that allows `http://localhost:4322` for local development. The local admin UI uses the configured
API proxy, so the target Worker validates admin credentials.

## Storage

- **D1** (`DB`): the `photos` and `photo_reactions` tables live in the shared `zyyv_dev`
  database. Migration file names in `migrations/` must stay identical to the names already recorded
  in `d1_migrations`, which is why the numbering skips `0004`-`0006` (owned by zyyv.dev). Apply
  new migrations with `pnpm --filter photos run db:migrations:apply`.
- **R2** (`PHOTOS`): `original/`, `compressed/` and `thumbnail/` prefixes, keyed by filename.
- **Cloudflare Images** (`IMAGES`): optional server-side fallback for generating variants when a
  client uploads without prepared previews.
- Public previews are served through the image CDN origin in `shared/constants/images.ts`.

## Checks

```bash
pnpm lint
pnpm knip --workspace packages/photos
pnpm --filter photos run typecheck
pnpm --filter photos run build
```

## Layout

```
app/
  components/
    gallery/     waterfall grid and cards
    detail/      full-screen photo dialog (controls, media, metadata)
    map/         Mapbox map view
    ripplable/   3D cover-flow view
    admin/       upload, edit and library management
    layout/      photo-specific controls for the shared site header
    ui/          SuperImage, Arthash placeholder, motion primitives
  composables/   gallery/, detail/, admin/
  pages/         index.vue (gallery), admin/index.vue
server/          Nitro API routes, Cloudflare bindings and photo utilities
shared/          types, constants and helpers shared by app and server
migrations/      D1 schema migrations
```
