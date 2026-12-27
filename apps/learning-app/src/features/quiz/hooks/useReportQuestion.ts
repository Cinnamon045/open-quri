import { useApi } from '@/lib/api-context'
import type { ReportQuestion } from '../types'

export function useReportQuestion(): ReportQuestion {
  const { mutateAsync } = useApi().useMutation('put', '/v1/quiz/questions/{question_id}/my-report')
  return async (questionId, reason) => {
    await mutateAsync({ params: { path: { question_id: questionId } }, body: { reason } })
  }
}
