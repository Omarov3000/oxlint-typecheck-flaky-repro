import type { ColumnLike } from './types'

export class Column<TType extends string> implements ColumnLike {
  __isCol = true as const
  constructor(public type: TType) {}
}

export const text = () => new Column('text')
export const integer = () => new Column('integer')
