import type { Preview } from '@storybook/react-vite'
import '../src/design-system/globals.css'
import { ThemeProvider } from '../src/design-system'

const preview: Preview = {
  globalTypes: {
    appearance: {
      description: 'Light or dark mode',
      toolbar: {
        title: 'Mode',
        icon: 'mirror',
        items: [
          { value: 'light', title: 'Light', icon: 'sun' },
          { value: 'dark', title: 'Dark', icon: 'moon' },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { appearance: 'light' },
  decorators: [
    (Story, context) => (
      <ThemeProvider appearance={context.globals.appearance === 'dark' ? 'dark' : 'light'}>
        <div className="min-h-screen bg-surface p-6 text-text">
          <Story />
        </div>
      </ThemeProvider>
    ),
  ],
  parameters: {
    layout: 'fullscreen',
    controls: { expanded: true, sort: 'requiredFirst' },
    options: {
      storySort: { order: ['Introduction', 'Foundations', ['Color', 'Typography', 'Spacing and shape'], 'Components'] },
    },
  },
  tags: ['autodocs'],
}

export default preview
