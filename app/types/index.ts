import type { Endpoints } from '@octokit/types'

export * from './article'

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

export interface Repo {
  id: number
  name: string
  html_url: string
  homepage: string | null
  description: string | null
  language: string | null
  stargazers_count: number
  forks_count: number
}
export type User = Endpoints['GET /user']['response']['data']
