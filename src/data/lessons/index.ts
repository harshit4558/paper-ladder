import type { Lesson } from './types'
import { vectors } from './vectors'
import { probability } from './probability'
import { embeddings } from './embeddings'
import { dot } from './dot'
import { softmax } from './softmax'
import { attention } from './attention'
export const lessons: Record<string, Lesson | undefined> = { vectors, probability, embeddings, dot, softmax, attention }
