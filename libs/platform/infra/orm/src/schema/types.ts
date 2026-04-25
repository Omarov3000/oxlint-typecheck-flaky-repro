/* oxlint-disable typescript/no-explicit-any */
export type RawSql = { query: string; params: any[] }
export type ColumnType = 'integer' | 'real' | 'text' | 'blob'
export type InsertionType = 'required' | 'optional' | 'virtual' | 'withDefault'

export interface ColumnMetadata {
  name: string
  dbName: string
  type: ColumnType
  insertType: InsertionType
}

export interface TableMetadata {
  name: string
  dbName: string
  columns: Record<string, ColumnMetadata>
}

export interface OrmDriver {
  run: (sql: RawSql) => Promise<any>
}
