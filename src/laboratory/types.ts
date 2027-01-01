import type { Store, Project } from './storage'
import type { Tank } from './useTank'
import type { SceneProps } from './Chart'
export type Context = SceneProps & {
  p: Project
  desk: Store
  tank: Tank
  edit: (change: Partial<Project>, store?: Partial<Store>) => void
  say: (s: string) => void
  open: (s: string) => void
  choose: (s: string) => void
  view: (s: string) => void
}
