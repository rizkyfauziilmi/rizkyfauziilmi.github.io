import { afterEach, vi } from "vitest"
import type * as ZustandExportedTypes from "zustand"
export * from "zustand"

const { create: actualCreate, createStore: actualCreateStore } =
  (await vi.importActual("zustand")) as typeof ZustandExportedTypes

// Reset functions for every store created during the test run.
export const storeResetFns = new Set<() => void>()

const createUncurried = <T>(
  stateCreator: ZustandExportedTypes.StateCreator<T>
) => {
  const store = actualCreate(stateCreator)
  const initialState = store.getInitialState()
  storeResetFns.add(() => {
    store.setState(initialState, true)
  })
  return store
}

// Supports both curried create()(stateCreator) and direct create(stateCreator).
export const create = (<T>(
  stateCreator?: ZustandExportedTypes.StateCreator<T>
) => {
  return typeof stateCreator === "function"
    ? createUncurried(stateCreator)
    : createUncurried
}) as typeof ZustandExportedTypes.create

const createStoreUncurried = <T>(
  stateCreator: ZustandExportedTypes.StateCreator<T>
) => {
  const store = actualCreateStore(stateCreator)
  const initialState = store.getInitialState()
  storeResetFns.add(() => {
    store.setState(initialState, true)
  })
  return store
}

// Supports both curried createStore()(stateCreator) and direct calls.
export const createStore = (<T>(
  stateCreator?: ZustandExportedTypes.StateCreator<T>
) => {
  return typeof stateCreator === "function"
    ? createStoreUncurried(stateCreator)
    : createStoreUncurried
}) as typeof ZustandExportedTypes.createStore

// Tests render with renderToString in Node, so no mounted React tree needs act().
afterEach(() => {
  storeResetFns.forEach((resetFn) => {
    resetFn()
  })
})
