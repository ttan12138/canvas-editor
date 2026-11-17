import { ControlType } from '../../../../dataset/enum/Control'
import { IValueSet } from '../../../../interface/Control'
import { Draw } from '../../Draw'

export interface IAssociationSyncPayload {
  associationId: string
  value: string | number
  controlType: ControlType
  sourceDraw: Draw
  sourceControlId: string
  multiSelectDelimiter?: string
  valueSets?: IValueSet[]
  // 位置（索引）联动：联动控件选项内容可能不同，按源选中位置映射到目标自身选项
  selectedIndices?: number[]
}

export class AssociationStateManager {
  private static instance: AssociationStateManager
  private associationStates: Map<string, { value: string | number; controlType: ControlType; multiSelectDelimiter?: string; valueSets?: IValueSet[]; selectedIndices?: number[] }> = new Map()
  private syncingAssociationId: string | null = null
  private focusedAssociationId: string | null = null
  private editorDraws: Set<Draw> = new Set()

  private constructor() {}

  public static getInstance(): AssociationStateManager {
    if (AssociationStateManager.instance) {
      return AssociationStateManager.instance
    }
    AssociationStateManager.instance = new AssociationStateManager()
    return AssociationStateManager.instance
  }

  public registerEditor(draw: Draw): void {
    this.editorDraws.add(draw)
  }

  public unregisterEditor(draw: Draw): void {
    this.editorDraws.delete(draw)
  }

  public setFocusedAssociation(associationId: string | null): void {
    this.focusedAssociationId = associationId
  }

  public getFocusedAssociation(): string | null {
    return this.focusedAssociationId
  }

  public isFocused(associationId: string): boolean {
    return this.focusedAssociationId === associationId
  }

  public getCurrentValue(associationId: string): string | number | undefined {
    return this.associationStates.get(associationId)?.value
  }

  public getMultiSelectDelimiter(associationId: string): string | undefined {
    return this.associationStates.get(associationId)?.multiSelectDelimiter
  }

  public getValueSets(associationId: string): IValueSet[] | undefined {
    return this.associationStates.get(associationId)?.valueSets
  }

  public setValue(
    associationId: string,
    value: string | number,
    controlType: ControlType,
    sourceDraw: Draw,
    sourceControlId: string,
    multiSelectDelimiter?: string,
    valueSets?: IValueSet[],
    selectedIndices?: number[]
  ): void {
    if (!associationId || !sourceControlId) return
    if (this.syncingAssociationId === associationId) return

    const state = this.associationStates.get(associationId)
    // 比较 value、multiSelectDelimiter 和 valueSets
    const valueSetsChanged = valueSets && state?.valueSets
      ? JSON.stringify(valueSets) !== JSON.stringify(state.valueSets)
      : valueSets !== state?.valueSets
    // 比较位置联动索引
    const indicesChanged = selectedIndices && state?.selectedIndices
      ? JSON.stringify(selectedIndices) !== JSON.stringify(state.selectedIndices)
      : selectedIndices !== state?.selectedIndices


    if (state?.value === value && state?.multiSelectDelimiter === multiSelectDelimiter && !valueSetsChanged && !indicesChanged) return


    this.associationStates.set(associationId, { value, controlType, multiSelectDelimiter, valueSets, selectedIndices })
    this.syncingAssociationId = associationId
    try {
      this.syncAllEditors(associationId, value, controlType, sourceDraw, sourceControlId, multiSelectDelimiter, valueSets, selectedIndices)
    } finally {
      this.syncingAssociationId = null
    }
  }

  private syncAllEditors(
    associationId: string,
    value: string | number,
    controlType: ControlType,
    sourceDraw: Draw,
    sourceControlId: string,
    multiSelectDelimiter?: string,
    valueSets?: IValueSet[],
    selectedIndices?: number[]
  ): void {
    this.editorDraws.forEach(draw => {
      draw.getControl().syncAssociationValue(
        associationId,
        value,
        controlType,
        draw === sourceDraw ? sourceControlId : '',
        multiSelectDelimiter,
        valueSets,
        selectedIndices
      )
    })
  }

  public clearAssociation(associationId: string): void {
    this.associationStates.delete(associationId)
  }

  public getAllAssociationIds(): string[] {
    return Array.from(this.associationStates.keys())
  }

  public isSyncing(associationId: string): boolean {
    return this.syncingAssociationId === associationId
  }
}