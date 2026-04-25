/* oxlint-disable typescript/no-explicit-any */
import type { InsertionType, ColumnMetadata } from './types'

export class Column<
  Name extends string = string,
  Type = unknown,
  InsertType extends InsertionType = 'optional',
> {
  __meta__!: ColumnMetadata
  __table__?: { getName: () => string; getDbName: () => string }
  __nameTag__!: Name
  __typeTag__!: Type
  __insertTag__!: InsertType
  constructor(_init: any) { void _init }
}
