// Run from the repository root after linking the InsForge CLI. Prints no credentials.
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync, chmodSync, existsSync } from 'node:fs'
const project = JSON.parse(readFileSync('.insforge/project.json', 'utf8'))
const secret = JSON.parse(execFileSync('npx', ['-y', '@insforge/cli', 'secrets', 'get', 'ANON_KEY', '--json'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }))
if (!project.oss_host || !secret.value) throw new Error('Link the project and ensure ANON_KEY is available.')
const file = 'frontend/.env.local'
let content = existsSync(file) ? readFileSync(file, 'utf8') : ''
for (const [key, value] of Object.entries({ VITE_INSFORGE_URL: project.oss_host, VITE_INSFORGE_ANON_KEY: secret.value })) {
  const line = `${key}=${value}`
  const expression = new RegExp(`^${key}=.*$`, 'm')
  content = expression.test(content) ? content.replace(expression, line) : `${content.trimEnd()}\n${line}\n`
}
writeFileSync(file, content.trimStart(), { mode: 0o600 }); chmodSync(file, 0o600)
console.log('Configured the ignored frontend environment with the linked project URL and public SDK key.')
