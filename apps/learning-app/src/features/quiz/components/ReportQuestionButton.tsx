import { useState } from 'react'
import { Button } from '@quri/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useTranslation } from '@/i18n/messages'
import type { QuestionReportReason, ReportQuestion } from '../types'

interface ReportQuestionButtonProps {
  questionId: string
  isTranslated: boolean
  onReport: ReportQuestion
}

/** Questions and translations are made by a model, so the learner needs a way to say one is wrong. */
export default function ReportQuestionButton({
  questionId,
  isTranslated,
  onReport,
}: Readonly<ReportQuestionButtonProps>) {
  const t = useTranslation()
  const [isOpen, setIsOpen] = useState(false)
  const [status, setStatus] = useState<'idle' | 'sending' | 'failed' | 'sent'>('idle')

  if (status === 'sent') {
    return (
      <p role="status" className="text-xs text-secondary-foreground">
        {t('quiz_report_sent')}
      </p>
    )
  }

  const send = async (reason: QuestionReportReason) => {
    setStatus('sending')
    try {
      await onReport(questionId, reason)
      setStatus('sent')
    } catch {
      setStatus('failed')
    }
  }

  return (
    <>
      <button
        type="button"
        className="cursor-pointer text-xs text-secondary-foreground underline underline-offset-2"
        onClick={() => setIsOpen(true)}
      >
        {t('quiz_report_button')}
      </button>
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>{t('quiz_report_title')}</DialogTitle>
            <DialogDescription>{t('quiz_report_description')}</DialogDescription>
          </DialogHeader>
          {status === 'failed' && (
            <p role="alert" className="text-sm text-primary">
              {t('quiz_report_failed')}
            </p>
          )}
          <div className="flex flex-col gap-2">
            <Button
              variant="outline"
              disabled={status === 'sending'}
              onClick={() => send('question')}
            >
              {t('quiz_report_reason_question')}
            </Button>
            {isTranslated && (
              <Button
                variant="outline"
                disabled={status === 'sending'}
                onClick={() => send('translation')}
              >
                {t('quiz_report_reason_translation')}
              </Button>
            )}
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setIsOpen(false)}>
              {t('quiz_report_cancel')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
