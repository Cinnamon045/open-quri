import { annotationsHandlers } from './handlers/annotations'
import { chatHandlers } from './handlers/chat'
import { materialsHandlers } from './handlers/materials'
import { progressHandlers } from './handlers/progress'
import { quizHandlers } from './handlers/quiz'
import { recommendationsHandlers } from './handlers/recommendations'
import { usersHandlers } from './handlers/users'

export const handlers = [
  ...annotationsHandlers,
  ...chatHandlers,
  ...materialsHandlers,
  ...progressHandlers,
  ...quizHandlers,
  ...recommendationsHandlers,
  ...usersHandlers,
]
