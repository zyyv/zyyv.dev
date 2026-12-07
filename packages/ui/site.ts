const devPorts = { main: 4321, photos: 4322 }
const productionOrigins = { main: 'https://zyyv.dev', photos: 'https://photos.zyyv.dev' }

export type Site = keyof typeof devPorts

export interface SiteLink {
  label: string
  to: string
  external?: boolean
}

export function getSitePort(site: Site) {
  return devPorts[site]
}

export function getSiteOrigin(site: Site, dev: boolean) {
  return dev ? `http://localhost:${getSitePort(site)}` : productionOrigins[site]
}
