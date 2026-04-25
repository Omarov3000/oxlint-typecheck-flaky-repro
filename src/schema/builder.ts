import { Table } from './table'
import { text } from './column'
import type { ColumnLike } from './types'

export function defineTable<T extends Record<string, ColumnLike>>(cols: T) {
  return new Table(cols)
}

export const users = defineTable({
  id: text(),
  name: text(),
  email: text(),
})

export const posts = defineTable({
  id: text(),
  title: text(),
  body: text(),
})
