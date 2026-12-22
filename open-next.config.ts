import { defineCloudflareConfig } from '@opennextjs/cloudflare'

export default {
  ...defineCloudflareConfig(),
  // `npm run build` runs the OpenNext build, so point it at plain Next here to
  // avoid calling itself.
  buildCommand: 'npx next build',
}
