import type { ColumnLike, SelectableForCols } from './types'

type ColsMap = Record<string, ColumnLike>

export class Table<TSelfCols extends ColsMap> {
  constructor(public cols: TSelfCols) {}

  make(data: unknown): SelectableForCols<TSelfCols> {
    return data as SelectableForCols<TSelfCols>
  }

  insert(data: Partial<SelectableForCols<TSelfCols>>): SelectableForCols<TSelfCols> {
    // None of these suppression comments work — warning still fires:
    // oxlint-disable-next-line typescript/no-unnecessary-type-assertion -- false positive
    // oxlint-disable-next-line typescript-eslint/no-unnecessary-type-assertion -- false positive
    // oxlint-disable-next-line no-unnecessary-type-assertion -- false positive
    const dataToInsert = this.make(
      data as unknown,
    ) as SelectableForCols<TSelfCols>

    return dataToInsert
  }
}
