import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent, within } from 'storybook/test'
import { buildLearnerModel } from '@/features/progress'
import { SidebarContent } from '@/features/navigation'
import { AppLayout } from '@/shells/web/components/AppLayout'
import { mockSidebarProps } from '@/stories/fixtures/mock-sidebar-data'
import { emptyProgress, lectures, progress } from './progress-screen.fixtures'
import { ProgressScreen } from './progress-screen'

const meta = {
  title: 'Screens/ProgressScreen',
  component: ProgressScreen,
  tags: ['autodocs'],
  parameters: { layout: 'fullscreen' },
  args: {
    courseTitle: 'AI Engineering',
    courseTitleLocale: 'en',
    model: buildLearnerModel(progress),
    lectures,
    onBack: fn(),
    onOpenLecture: fn(),
    onOpenSource: fn(),
    onOpenResult: fn(),
    onConfidenceChange: fn(),
    onTranslationProblemChange: fn(),
  },
  decorators: [
    (Story) => {
      const [sidebarOpen, setSidebarOpen] = useState(true)
      return (
        <AppLayout
          sidebarOpen={sidebarOpen}
          onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
          sidebar={<SidebarContent {...mockSidebarProps} />}
          activeCourseSlug="llm-2026s"
        >
          <Story />
        </AppLayout>
      )
    },
  ],
} satisfies Meta<typeof ProgressScreen>

export default meta
type Story = StoryObj<typeof meta>

/** One topic to review, one strong topic and one without enough answers. */
export const WithResults: Story = {}

/** Before the first quiz. No score is shown. */
export const Empty: Story = { args: { model: buildLearnerModel(emptyProgress) } }

/** The answers behind a result, including one taken in another language. */
export const AnswersShown: Story = {
  play: async ({ canvasElement }) => {
    const [firstToggle] = within(canvasElement).getAllByRole('button', { expanded: false })
    await userEvent.click(firstToggle)
    await expect(firstToggle).toHaveAttribute('aria-expanded', 'true')
  },
}
