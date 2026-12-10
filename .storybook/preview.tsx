import type { Preview } from '@storybook/react-vite'
import '@radix-ui/themes/styles.css'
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
        <div style={{ padding: 24 }}>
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
