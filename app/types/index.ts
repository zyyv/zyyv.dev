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

export type BaseRepo = Endpoints['GET /users/{username}/repos']['response']['data'][number]
export type RepoLanguages = Endpoints['GET /repos/{owner}/{repo}/languages']['response']['data']
export interface Repo {
  id: BaseRepo['id']
  name: string
  full_name: string
  html_url: string
  homepage: string | null
  description: string | null
  language: string | null
  stargazers_count: number
  forks_count: number
  languages: string[]
}
export type User = Endpoints['GET /user']['response']['data']
