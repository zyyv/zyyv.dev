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
