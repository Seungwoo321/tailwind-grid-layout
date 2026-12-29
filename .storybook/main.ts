import type { StorybookConfig } from '@storybook/react-vite'

const config: StorybookConfig = {
  stories: [
    '../stories/**/*.mdx',
    '../stories/**/*.stories.@(js|jsx|ts|tsx)',
  ],

  addons: ['@storybook/addon-docs'],

  framework: {
    name: '@storybook/react-vite',
    options: {},
  },

  viteFinal: async (config) => {
    const tailwindcss = await import('@tailwindcss/vite').then(m => m.default)
    config.plugins?.push(tailwindcss())

    if (process.env.STORYBOOK_BASE) {
      config.base = process.env.STORYBOOK_BASE
    }

    config.build ??= {}
    config.build.rollupOptions ??= {}
    config.build.rollupOptions.preserveEntrySignatures = 'strict'
    config.build.rollupOptions.output = {
      ...config.build.rollupOptions.output,
      preserveModules: true,
      entryFileNames: 'assets/[hash].js',
    }
    return config
  }
}

export default config
