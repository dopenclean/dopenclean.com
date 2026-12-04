import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  appType: 'mpa',
  build: {
    rolldownOptions: { input: ['index.html', 'helper.html', 'about.html', 'projects.html'] },
  },
})
