import { lazy, type ComponentType, type LazyExoticComponent } from 'react'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type W = LazyExoticComponent<ComponentType<any>>
export const WIDGETS: Record<string, W> = {}
void lazy
