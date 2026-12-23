import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
/** The site holds a visitor's Claude key, so the built page may only run its own code and only talk to Claude. Papers come from any https site. */
const rules = "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob:; worker-src 'self' blob:; connect-src 'self' https:; base-uri 'none'; form-action 'none'"
const guard: Plugin = { name: 'content-rules', apply: 'build', transformIndexHtml: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: rules }, injectTo: 'head-prepend' }] }
export default defineConfig({ plugins: [react(), guard], base: './' })
