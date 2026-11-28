import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { isIP } from 'node:net'
import { networkInterfaces } from 'node:os'

function isPrivateIpv4(address) {
  const octets = address.split('.').map(Number)
  return octets.length === 4 && (
    octets[0] === 10 ||
    (octets[0] === 172 && octets[1] >= 16 && octets[1] <= 31) ||
    (octets[0] === 192 && octets[1] === 168)
  )
}

function validateProductionApiUrl(value) {
  if (!value) {
    throw new Error('Set VITE_API_URL to the public HTTPS API URL, including /api, in the deployment environment.')
  }

  let url
  try {
    url = new URL(value)
  } catch {
    throw new Error('VITE_API_URL must be a valid public HTTPS API URL ending in /api.')
  }

  const hostname = url.hostname.replace(/^\[|\]$/g, '').toLowerCase()
  const privateIpv6 = isIP(hostname) === 6 && (
    hostname === '::1' || hostname.startsWith('fc') || hostname.startsWith('fd') || hostname.startsWith('fe80:')
  )
  const ipv4 = isIP(hostname) === 4 ? hostname : ''
  const nonPublicIpv4 = ipv4 && (
    isPrivateIpv4(ipv4) ||
    ipv4.startsWith('127.') ||
    ipv4.startsWith('169.254.') ||
    ipv4.startsWith('0.')
  )

  if (
    url.protocol !== 'https:' ||
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    privateIpv6 ||
    nonPublicIpv4 ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    url.pathname.replace(/\/+$/, '') !== '/api'
  ) {
    throw new Error('VITE_API_URL must use a public HTTPS host, include /api, and contain no local address or credentials.')
  }
}

function usePresentationNetworkAddress(server) {
  server.middlewares.use('/__presentation/network-address', (_request, response) => {
    const addresses = Object.values(networkInterfaces())
      .flatMap((interfaces) => interfaces || [])
      .filter(({ address, family, internal }) =>
        !internal && (family === 'IPv4' || family === 4) && isPrivateIpv4(address),
      )
      .map(({ address }) => address)

    response.setHeader('Cache-Control', 'no-store')
    response.setHeader('Content-Type', 'application/json')
    response.end(JSON.stringify({ addresses: [...new Set(addresses)] }))
  })
}

function presentationNetworkAddressPlugin() {
  return {
    name: 'presentation-network-address',
    configureServer: usePresentationNetworkAddress,
    configurePreviewServer: usePresentationNetworkAddress,
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  if (mode === 'production') validateProductionApiUrl(env.VITE_API_URL)

  return {
    plugins: [react(), presentationNetworkAddressPlugin()],
    server: { host: '0.0.0.0' },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules/recharts') || id.includes('node_modules/d3-')) return 'charts'
            if (id.includes('node_modules/react-dom') || id.includes('node_modules/react/') || id.includes('node_modules/react-router')) return 'vendor'
          },
        },
      },
    },
  }
})
