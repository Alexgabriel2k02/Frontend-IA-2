const countFormatter = new Intl.NumberFormat('pt-BR')
const percentFormatter = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 })

export function formatCount(value) {
  return value == null ? '—' : countFormatter.format(value)
}

export function formatRate(value) {
  return value == null ? '—' : `${percentFormatter.format(value * 100)}%`
}

export function dataSourceLabel(source, mixedSources = false) {
  if (mixedSources) return 'Fontes mistas'
  if (source === 'simulated') return 'Demonstrativa'
  if (source === 'recorded') return 'Registrada'
  if (source === 'unmeasured') return 'Ainda não medida'
  return 'Origem não informada'
}

export function dataSourceCountsLabel({ simulated = 0, recorded = 0, unmeasured = 0 } = {}) {
  const sources = [
    ['Demonstrativa', simulated],
    ['Registrada', recorded],
    ['Ainda não medida', unmeasured],
  ].filter(([, count]) => Number(count) > 0)
  return sources.length
    ? sources.map(([label, count]) => `${label}: ${formatCount(count)}`).join(' · ')
    : 'Origem não informada'
}

export function dashboardSourceCounts(dashboard) {
  const sources = dashboard?.data_sources || {}
  return [
    { key: 'simulated_publications', label: 'Publicações demonstrativas', value: sources.simulated_publications ?? null },
    { key: 'recorded_publications', label: 'Publicações com dados registrados', value: sources.recorded_publications ?? null },
    { key: 'unmeasured_publications', label: 'Publicações ainda não medidas', value: sources.unmeasured_publications ?? null },
  ]
}

export function experimentResultsPayload(formData, variantKeys = ['A', 'B']) {
  const fields = ['impressions', 'clicks', 'downloads', 'signups', 'active_users']
  return {
    variants: variantKeys.map((variant_key) => ({
      variant_key,
      ...Object.fromEntries(fields.map((field) => [
        field,
        Number(formData.get(`${variant_key}_${field}`)),
      ])),
    })),
    is_simulated: formData.get('is_simulated') === 'on',
  }
}
