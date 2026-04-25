export type ColumnLike = { __isCol: true; type: string }

export type OmitNever<T> = {
  [K in keyof T as T[K] extends never ? never : K]: T[K]
}

export type RawSelectable<TCols> = {
  [K in keyof TCols]: TCols[K] extends ColumnLike ? string : never
}

export type SelectableForCols<TCols> = OmitNever<RawSelectable<TCols>>
