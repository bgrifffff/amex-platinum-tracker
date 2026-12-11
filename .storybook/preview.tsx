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
        {/* The app's pink scene behind every story, so frosted glass reads as it does in
            the app. Docs pages show stories inline, so only full stories fill the screen. */}
        <div className={`ds-scene p-6 text-text ${context.viewMode === 'docs' ? '' : 'min-h-screen'}`}>
          <Story />
        </div>
      </ThemeProvider>
    ),
  ],
  parameters: {
    // Accessibility violations fail the story's test (npx vitest --project=storybook).
    a11y: { test: 'error' },
    layout: 'fullscreen',
    controls: { expanded: true, sort: 'requiredFirst' },
    options: {
      storySort: { order: ['Introduction', 'Foundations', ['Color', 'Typography', 'Spacing and shape'], 'Components'] },
    },
  },
  tags: ['autodocs'],
}

export default preview
