export interface PostPreview {
  id: string
  title: string
  description: string
  path: string
  date: string
  tags: string[]
  lang: string
  readingMinutes: number
}

export const projectRoles = [
  'author',
  'maintainer',
  'contributor',
  'core-team',
  'designer',
] as const
export type ProjectRole = (typeof projectRoles)[number]

export interface Repo {
  id: number
  name: string
  role: ProjectRole[]
  html_url: string
  homepage: string | null
  description: string | null
  language: string | null
  stargazers_count: number
  forks_count: number
}
