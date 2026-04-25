/* oxlint-disable typescript/no-explicit-any */
import { Column } from './column'
class FilterObject {}
import type { TableMetadata, OrmDriver, RawSql } from './types'

type ColumnLike = Column<any, any, any>

export type ColumnsOnly<T> = OmitNever<{
  [K in keyof T]: T[K] extends ColumnLike ? T[K] : never
}>

type RawSelectable<T> = {
  [K in keyof T]: T[K] extends Column<any, infer V, infer I>
    ? I extends 'virtual'
      ? never
      : I extends 'required'
        ? V
        : I extends 'withDefault'
          ? V
          : V | undefined
    : never
}
type OmitNever<T> = { [K in keyof T as T[K] extends never ? never : K]: T[K] }

type RequiredInsertFields<T> = {
  [K in keyof T]: T[K] extends Column<any, infer V, infer I>
    ? I extends 'required'
      ? V
      : never
    : never
}
type OptionalInsertFields<T> = {
  [K in keyof T]: T[K] extends Column<any, infer V, infer I>
    ? I extends 'optional' | 'withDefault'
      ? V
      : never
    : never
}

export type SelectableForCols<T> = OmitNever<RawSelectable<T>>
export type InsertableForCols<T> = OmitNever<RequiredInsertFields<T>> &
  Partial<OmitNever<OptionalInsertFields<T>>>

export interface TableConstructorOptions<
  Name extends string,
  TCols extends Record<string, Column<any, any, any>>,
> {
  name: Name
  columns: TCols
}

export abstract class BaseTable<
  Name extends string,
  TCols extends Record<string, Column<any, any, any>>,
> {
  readonly __meta__: TableMetadata
  readonly __columns__: TCols
  readonly __db__!: { getDriver: () => OrmDriver }

  constructor(options: TableConstructorOptions<Name, TCols>) {
    this.__columns__ = options.columns
    this.__meta__ = { name: options.name, dbName: options.name, columns: {} } as TableMetadata
  }

  make<TSelf extends this, TSelfCols extends ColumnsOnly<TSelf>>(
    this: TSelf,
    _overrides?: Partial<InsertableForCols<TSelfCols>>,
  ): SelectableForCols<TSelfCols> {
    void this
    return {} as any
  }
}

export class Table<
  Name extends string,
  TCols extends Record<string, Column<any, any, any>>,
> extends BaseTable<Name, TCols> {
  async insert<TSelf extends this, TSelfCols extends ColumnsOnly<TSelf>>(
    this: TSelf,
    data: InsertableForCols<TSelfCols>,
  ): Promise<SelectableForCols<TSelfCols>> {
    // The cast IS load-bearing — make's TSelfCols is independently inferred from `this`,
    // distinct from insert's TSelfCols. Removing it is a tsc TS2322 in some shapes.
    const dataToInsert = this.make(
      data as any,
    ) as SelectableForCols<TSelfCols>
    return dataToInsert
  }

  update<TSelf extends this, TSelfCols extends ColumnsOnly<TSelf>>(
    this: TSelf,
    _options: {
      data: Partial<InsertableForCols<TSelfCols>>
      where: RawSql | FilterObject
    },
  ): Promise<void> {
    void this
    return Promise.resolve()
  }
}
