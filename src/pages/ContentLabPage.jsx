import { useEffect, useState } from 'react'
import { Beaker, FlaskConical, Lightbulb, Sparkles } from 'lucide-react'
import { api } from '../api.js'
import { dashboardSourceCounts, dataSourceCountsLabel, dataSourceLabel, experimentResultsPayload, formatCount, formatRate } from '../contentLabUtils.js'
import { Notice, PageState } from '../ui.jsx'

const formats = [
  ['reels', 'Reels'],
  ['carousel', 'Carrossel'],
  ['image', 'Imagem'],
]
const journeyStages = [
  ['awareness', 'Descoberta'],
  ['consideration', 'Consideração'],
  ['conversion', 'Conversão'],
  ['retention', 'Retenção'],
]
const number = formatCount
const percent = formatRate
const formatLabel = (value) => formats.find(([key]) => key === value)?.[1] || value
const stageLabel = (value) => journeyStages.find(([key]) => key === value)?.[1] || value

export default function ContentLabPage() {
  const [analysis, setAnalysis] = useState(null)
  const [analysisLoading, setAnalysisLoading] = useState(true)
  const [analysisError, setAnalysisError] = useState('')
  const [dashboard, setDashboard] = useState(null)
  const [dashboardLoading, setDashboardLoading] = useState(true)
  const [dashboardError, setDashboardError] = useState('')
  const [trends, setTrends] = useState(null)
  const [trendsLoading, setTrendsLoading] = useState(true)
  const [trendsError, setTrendsError] = useState('')
  const [experiments, setExperiments] = useState([])
  const [experimentsLoading, setExperimentsLoading] = useState(true)
  const [experimentsError, setExperimentsError] = useState('')
  const [generationInput, setGenerationInput] = useState({ topic: '', format: 'reels', journey_stage: 'awareness' })
  const [generated, setGenerated] = useState(null)
  const [generating, setGenerating] = useState(false)
  const [generationError, setGenerationError] = useState('')
  const [experimentInput, setExperimentInput] = useState({
    title: '',
    theme: '',
    format: 'reels',
    journey_stage: 'awareness',
    captions: ['', ''],
  })
  const [savingExperiment, setSavingExperiment] = useState(false)
  const [experimentActionError, setExperimentActionError] = useState('')
  const [experimentSuccess, setExperimentSuccess] = useState('')

  async function loadAnalysis() {
    setAnalysisLoading(true)
    setAnalysisError('')
    try {
      setAnalysis(await api.contentAnalysis())
    } catch (issue) {
      setAnalysisError(issue.message)
    } finally {
      setAnalysisLoading(false)
    }
  }

  async function loadDashboard() {
    setDashboardLoading(true)
    setDashboardError('')
    try {
      setDashboard(await api.dashboard())
    } catch (issue) {
      setDashboardError(issue.message)
    } finally {
      setDashboardLoading(false)
    }
  }

  async function loadTrends() {
    setTrendsLoading(true)
    setTrendsError('')
    try {
      setTrends(await api.topicTrends())
    } catch (issue) {
      setTrendsError(issue.message)
    } finally {
      setTrendsLoading(false)
    }
  }

  async function loadExperiments(showLoading = false) {
    if (showLoading) setExperimentsLoading(true)
    setExperimentsError('')
    try {
      setExperiments(await api.contentExperiments())
    } catch (issue) {
      setExperimentsError(issue.message)
    } finally {
      if (showLoading) setExperimentsLoading(false)
    }
  }

  useEffect(() => {
    loadAnalysis()
    loadDashboard()
    loadTrends()
    loadExperiments(true)
  }, [])

  async function generateVariations(event) {
    event.preventDefault()
    setGenerationError('')
    setGenerated(null)
    setGenerating(true)
    try {
      setGenerated(await api.generateContentVariations(generationInput))
    } catch (issue) {
      setGenerationError(issue.message)
    } finally {
      setGenerating(false)
    }
  }

  async function createExperiment(event) {
    event.preventDefault()
    setExperimentActionError('')
    setExperimentSuccess('')
    setSavingExperiment(true)
    try {
      await api.createContentExperiment({
        title: experimentInput.title.trim(),
        theme: experimentInput.theme.trim(),
        format: experimentInput.format,
        journey_stage: experimentInput.journey_stage,
        variants: experimentInput.captions.map((caption) => ({ caption: caption.trim() })),
      })
      setExperimentSuccess('Experimento criado sem métricas fictícias. Registre os dados observados depois do teste.')
      setExperimentInput((current) => ({ ...current, title: '', captions: ['', ''] }))
      await loadExperiments()
    } catch (issue) {
      setExperimentActionError(issue.message)
    } finally {
      setSavingExperiment(false)
    }
  }

  function useGeneratedVariation(index, target) {
    const caption = generated?.variations?.[index]
    if (!caption) return
    setExperimentInput((current) => {
      const captions = [...current.captions]
      captions[target] = caption
      return { ...current, captions }
    })
  }

  const analysisItems = analysis?.items || []
  const topicItems = trends?.topics || []

  return (
    <div className="content-lab-layout">
      <section className="panel content-lab-panel" aria-busy={dashboardLoading}>
        <div className="panel-heading">
          <div><h2>Origem dos dados</h2><p>Contagens fornecidas pelo dashboard da API.</p></div>
        </div>
        <PageState loading={dashboardLoading} error={dashboardError} empty={!dashboard} emptyText="O dashboard não retornou as origens dos dados.">
          <div className="content-source-counts">
            {dashboardSourceCounts(dashboard).map(({ key, label, value }) => <div className="content-source-count" key={key}>
              <span>{label}</span><strong>{number(value)}</strong>
            </div>)}
          </div>
        </PageState>
      </section>

      <section className="panel content-lab-panel">
        <div className="panel-heading">
          <div className="heading-with-icon"><span className="recommendation-icon"><FlaskConical size={18} /></span><div><h2>Desempenho das publicações</h2><p>Métricas e agregados retornados pela API para sua conta.</p></div></div>
          {analysis && <span className="status-pill">{number(analysis.total_publications)} publicações</span>}
        </div>
        <PageState loading={analysisLoading} error={analysisError} empty={!analysisItems.length} emptyText="Sua conta ainda não tem publicações para analisar.">
          <div className="table-scroll"><table className="data-table content-lab-table"><thead><tr><th>PUBLICAÇÃO</th><th>TEMA</th><th>FORMATO</th><th>EXPOSIÇÕES</th><th>VISUALIZAÇÕES</th><th>ALCANCE</th><th>CURTIDAS</th><th>COMENTÁRIOS</th><th>COMPARTILHAMENTOS</th><th>CLIQUES</th><th>DOWNLOADS</th><th>CADASTROS</th><th>USUÁRIOS ATIVOS</th><th>ENGAJAMENTO / EXPOSIÇÃO</th><th>CLIQUES / EXPOSIÇÃO</th><th>DOWNLOADS / CLIQUES</th><th>CADASTROS / DOWNLOADS</th><th>ATIVOS / CADASTROS</th><th>ATIVOS / EXPOSIÇÃO</th><th>ORIGEM</th></tr></thead><tbody>
            {analysisItems.map((item) => <tr key={item.publication_id}><td>{item.title}</td><td>{item.theme}</td><td>{formatLabel(item.format)}</td><td>{number(item.exposures)}</td><td>{number(item.views)}</td><td>{number(item.reach)}</td><td>{number(item.likes)}</td><td>{number(item.comments)}</td><td>{number(item.shares)}</td><td>{number(item.clicks)}</td><td>{number(item.downloads)}</td><td>{number(item.signups)}</td><td>{number(item.active_users)}</td><td>{percent(item.engagement_rate)}</td><td>{percent(item.click_rate)}</td><td>{percent(item.download_rate)}</td><td>{percent(item.signup_rate)}</td><td>{percent(item.activation_rate)}</td><td>{percent(item.active_user_rate)}</td><td>{dataSourceLabel(item.data_source || (item.is_simulated ? 'simulated' : item.has_metrics || item.has_conversions ? 'recorded' : 'unmeasured'))}</td></tr>)}
          </tbody></table></div>
          {analysis?.total_publications > analysisItems.length && <p className="small-muted">A tabela lista até {number(analysisItems.length)} publicações; os agregados abaixo consideram os dados retornados pela API.</p>}
        </PageState>
        <div className="content-analysis-grid">
          <PerformanceBreakdown title="Conversão por tema" labelKey="theme" groups={analysis?.by_theme || []} />
          <PerformanceBreakdown title="Conversão por formato" labelKey="format" groups={analysis?.by_format || []} />
        </div>
        <div className="panel-heading content-subheading"><div><h3>Padrões nas legendas</h3><p>Compara publicações com e sem cada termo; diferenças são associações observadas, não causa. Curtidas, comentários e compartilhamentos por termo não são fornecidos por este endpoint.</p></div></div>
        <PageState loading={analysisLoading} error={analysisError} empty={!(analysis?.caption_patterns || []).length} emptyText="Ainda não há amostra suficiente de legendas para comparar termos.">
          <div className="table-scroll"><table className="data-table content-lab-table"><thead><tr><th>TERMO</th><th>POSTS COM</th><th>POSTS SEM</th><th>EXPOSIÇÕES COM</th><th>EXPOSIÇÕES SEM</th><th>VISUALIZAÇÕES COM</th><th>VISUALIZAÇÕES SEM</th><th>ALCANCE COM</th><th>ALCANCE SEM</th><th>CLIQUES COM</th><th>CLIQUES SEM</th><th>DOWNLOADS COM</th><th>DOWNLOADS SEM</th><th>CADASTROS COM</th><th>CADASTROS SEM</th><th>ATIVOS COM</th><th>ATIVOS SEM</th><th>CLIQUES / EXPOSIÇÃO COM</th><th>CLIQUES / EXPOSIÇÃO SEM</th><th>DOWNLOADS / CLIQUES COM</th><th>DOWNLOADS / CLIQUES SEM</th><th>CADASTROS / DOWNLOADS COM</th><th>CADASTROS / DOWNLOADS SEM</th><th>ATIVOS / EXPOSIÇÃO COM</th><th>ATIVOS / EXPOSIÇÃO SEM</th><th>ORIGEM COM</th><th>ORIGEM SEM</th></tr></thead><tbody>
            {(analysis?.caption_patterns || []).map((item) => <tr key={item.term}><td>{item.term}</td><td>{number(item.publications_with)}</td><td>{number(item.publications_without)}</td><td>{number(item.exposures_with)}</td><td>{number(item.exposures_without)}</td><td>{number(item.views_with)}</td><td>{number(item.views_without)}</td><td>{number(item.reach_with)}</td><td>{number(item.reach_without)}</td><td>{number(item.clicks_with)}</td><td>{number(item.clicks_without)}</td><td>{number(item.downloads_with)}</td><td>{number(item.downloads_without)}</td><td>{number(item.signups_with)}</td><td>{number(item.signups_without)}</td><td>{number(item.active_users_with)}</td><td>{number(item.active_users_without)}</td><td>{percent(item.click_rate_with)}</td><td>{percent(item.click_rate_without)}</td><td>{percent(item.download_rate_with)}</td><td>{percent(item.download_rate_without)}</td><td>{percent(item.signup_rate_with)}</td><td>{percent(item.signup_rate_without)}</td><td>{percent(item.active_user_rate_with)}</td><td>{percent(item.active_user_rate_without)}</td><td>{dataSourceCountsLabel({ simulated: item.simulated_publications_with, recorded: item.recorded_publications_with, unmeasured: item.unmeasured_publications_with })}</td><td>{dataSourceCountsLabel({ simulated: item.simulated_publications_without, recorded: item.recorded_publications_without, unmeasured: item.unmeasured_publications_without })}</td></tr>)}
          </tbody></table></div>
        </PageState>
        <Notice>As comparações agregam os dados cadastrados por publicação. Se houver campanhas demonstrativas, os resultados são simulados e permanecem identificados como tal.</Notice>
        {analysis?.note && <Notice>{analysis.note}</Notice>}
      </section>

      <section className="panel content-lab-panel">
        <div className="panel-heading"><div className="heading-with-icon"><span className="recommendation-icon"><Lightbulb size={18} /></span><div><h2>Tendências de temas</h2><p>Indicadores retornados pelo endpoint de tendências.</p></div></div></div>
        <Notice>O índice do Google Trends é relativo ao período e às pesquisas comparadas; não representa volume absoluto de buscas.</Notice>
        <PageState loading={trendsLoading} error={trendsError} empty={!topicItems.length} emptyText="A API não retornou tendências de temas.">
          <div className="topic-trend-list">{topicItems.map((topic) => <article className="topic-trend-card" key={topic.topic}>
            <div className="topic-trend-heading"><strong>{topic.topic}</strong><span>Índice de interesse: {number(topic.interest_index)} · variação {topic.change_percent == null ? '—' : `${number(topic.change_percent)}%`}</span></div>
            <div className="topic-trend-series" aria-label={`Série mensal de interesse para ${topic.topic}`}>
              {(topic.series || []).map((point) => <div className="topic-trend-point" key={point.month} title={`${point.month}: ${point.interest_index}`}><span style={{ height: `${point.interest_index}%` }} /><small>{point.month.slice(5)}</small></div>)}
            </div>
          </article>)}</div>
        </PageState>
        {Boolean(trends?.related_topics?.length) && <div className="related-topic-list"><strong>Pesquisas relacionadas em alta</strong><div>{trends.related_topics.map((item) => <span className="theme-tag" key={item.query}>{item.query}{item.change ? ` · ${item.change}` : ''}</span>)}</div></div>}
        {trends?.note && <Notice>{trends.note}</Notice>}
        {!trends && !trendsLoading && trendsError.toLocaleLowerCase('pt-BR').includes('serpapi_api_key') && <Notice tone="warn">Adicione a chave SerpAPI ao ambiente do backend para habilitar dados reais de pesquisa.</Notice>}
      </section>

      <section className="panel content-lab-panel">
        <div className="panel-heading"><div className="heading-with-icon"><span className="recommendation-icon"><Sparkles size={18} /></span><div><h2>Gerar variações de legenda</h2><p>A geração pode usar modelos locais demonstrativos ou o provedor configurado no backend.</p></div></div></div>
        <form className="content-lab-form" onSubmit={generateVariations}>
          <label className="form-label">Tema<input value={generationInput.topic} onChange={(event) => setGenerationInput((current) => ({ ...current, topic: event.target.value }))} maxLength={100} required placeholder="Ex.: organização financeira" /></label>
          <div className="form-two-col">
            <label className="form-label">Formato<select value={generationInput.format} onChange={(event) => setGenerationInput((current) => ({ ...current, format: event.target.value }))}>{formats.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
            <label className="form-label">Etapa da jornada<select value={generationInput.journey_stage} onChange={(event) => setGenerationInput((current) => ({ ...current, journey_stage: event.target.value }))}>{journeyStages.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
          </div>
          {generationError && <div className="form-alert" role="alert">{generationError}</div>}
          <button className="button button-primary" disabled={generating}>{generating ? 'Gerando...' : 'Gerar 3 variações'}</button>
        </form>
        {generated && <div className="generated-variations">
          <Notice tone={generated.is_simulated ? 'warn' : 'info'}>{generated.note || (generated.is_simulated ? 'Variações simuladas.' : 'Variações geradas pela API.')}</Notice>
          {generated.variations.map((variation, index) => <article className="generated-variation" key={`${index}-${variation}`}>
            <div><strong>Variação {index + 1}</strong><p>{variation}</p></div>
            <div className="generated-variation-actions"><button className="text-button" type="button" onClick={() => useGeneratedVariation(index, 0)}>Usar em A</button><button className="text-button" type="button" onClick={() => useGeneratedVariation(index, 1)}>Usar em B</button></div>
          </article>)}
        </div>}
      </section>

      <section className="panel content-lab-panel">
        <div className="panel-heading"><div className="heading-with-icon"><span className="recommendation-icon"><Beaker size={18} /></span><div><h2>Experimentos de legendas</h2><p>Cadastre o teste e informe os resultados observados para cada versão.</p></div></div></div>
        <Notice tone="warn">A distribuição aleatória no Instagram e a atribuição de instalações/ativações não são automáticas sem integração com a ferramenta de anúncios e com os eventos do app. Não use resultados demonstrativos como evidência.</Notice>
        <form className="content-lab-form" onSubmit={createExperiment}>
          <label className="form-label">Título do experimento<input value={experimentInput.title} onChange={(event) => setExperimentInput((current) => ({ ...current, title: event.target.value }))} maxLength={120} required /></label>
          <label className="form-label">Tema<input value={experimentInput.theme} onChange={(event) => setExperimentInput((current) => ({ ...current, theme: event.target.value }))} maxLength={100} required /></label>
          <div className="form-two-col">
            <label className="form-label">Formato<select value={experimentInput.format} onChange={(event) => setExperimentInput((current) => ({ ...current, format: event.target.value }))}>{formats.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
            <label className="form-label">Etapa da jornada<select value={experimentInput.journey_stage} onChange={(event) => setExperimentInput((current) => ({ ...current, journey_stage: event.target.value }))}>{journeyStages.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
          </div>
          {experimentInput.captions.map((caption, index) => <label className="form-label" key={index}>Legenda {index === 0 ? 'A' : 'B'}<textarea value={caption} onChange={(event) => setExperimentInput((current) => { const captions = [...current.captions]; captions[index] = event.target.value; return { ...current, captions } })} maxLength={2000} rows="3" required /></label>)}
          {experimentActionError && <div className="form-alert" role="alert">{experimentActionError}</div>}
          {experimentSuccess && <div className="success-alert" role="status">{experimentSuccess}</div>}
          <button className="button button-primary" disabled={savingExperiment}>{savingExperiment ? 'Salvando...' : 'Salvar experimento'}</button>
        </form>
        <PageState loading={experimentsLoading} error={experimentsError} empty={!experiments.length} emptyText="Nenhum experimento foi salvo nesta conta.">
          <div className="content-experiment-list">{experiments.map((experiment) => <ExperimentCard key={experiment.id} experiment={experiment} onSaved={loadExperiments} />)}</div>
        </PageState>
      </section>
    </div>
  )
}

function PerformanceBreakdown({ title, labelKey, groups }) {
  const label = labelKey === 'format' ? 'Formato' : 'Tema'
  return (
    <section className="content-breakdown">
      <h3>{title}</h3>
      {!groups.length ? <p className="small-muted">Sem dados disponíveis.</p> : <div className="table-scroll"><table className="data-table content-lab-table">
        <thead><tr><th>{label.toUpperCase()}</th><th>PUBLICAÇÕES</th><th>EXPOSIÇÕES</th><th>VISUALIZAÇÕES</th><th>ALCANCE</th><th>CURTIDAS</th><th>COMENTÁRIOS</th><th>COMPARTILHAMENTOS</th><th>CLIQUES</th><th>DOWNLOADS</th><th>CADASTROS</th><th>USUÁRIOS ATIVOS</th><th>ENGAJAMENTO / EXPOSIÇÃO</th><th>CLIQUES / EXPOSIÇÃO</th><th>DOWNLOADS / CLIQUES</th><th>CADASTROS / DOWNLOADS</th><th>ATIVOS / CADASTROS</th><th>ATIVOS / EXPOSIÇÃO</th><th>ORIGEM</th></tr></thead>
        <tbody>{groups.map((item) => <tr key={item[labelKey]}><td>{labelKey === 'format' ? formatLabel(item[labelKey]) : item[labelKey]}</td><td>{number(item.publications)}</td><td>{number(item.exposures)}</td><td>{number(item.views)}</td><td>{number(item.reach)}</td><td>{number(item.likes)}</td><td>{number(item.comments)}</td><td>{number(item.shares)}</td><td>{number(item.clicks)}</td><td>{number(item.downloads)}</td><td>{number(item.signups)}</td><td>{number(item.active_users)}</td><td>{percent(item.engagement_rate)}</td><td>{percent(item.click_rate)}</td><td>{percent(item.download_rate)}</td><td>{percent(item.signup_rate)}</td><td>{percent(item.activation_rate)}</td><td>{percent(item.active_user_rate)}</td><td>{dataSourceCountsLabel({ simulated: item.simulated_publications, recorded: item.recorded_publications, unmeasured: item.unmeasured_publications })}</td></tr>)}</tbody>
      </table></div>}
    </section>
  )
}

function ExperimentCard({ experiment, onSaved }) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const simulated = experiment.is_simulated

  async function saveResults(event) {
    event.preventDefault()
    setError('')
    setSuccess('')
    setSaving(true)
    const form = new FormData(event.currentTarget)
    try {
      await api.recordContentExperimentResults(
        experiment.id,
        experimentResultsPayload(form, experiment.variants.map(({ variant_key }) => variant_key)),
      )
      setSuccess('Resultados observados atualizados.')
      await onSaved()
    } catch (issue) {
      setError(issue.message)
    } finally {
      setSaving(false)
    }
  }

  const source = experiment.measurement_source
    || (experiment.is_simulated ? 'simulated' : experiment.results_recorded ? 'recorded' : null)
  const statusLabel = experiment.results_recorded
    ? `${experiment.status === 'incomplete' ? 'Dados parciais · ' : ''}${dataSourceLabel(source)}`
    : 'Sem resultados'

  return <article className="content-experiment-card">
    <div className="content-experiment-heading"><div><h3>{experiment.title}</h3><span>{experiment.theme} · {formatLabel(experiment.format)} · {stageLabel(experiment.journey_stage)}</span></div><span className={`status-pill ${experiment.status === 'measured' ? 'status-active' : 'status-planned'}`}>{statusLabel}</span></div>
    <div className="content-experiment-variants">{experiment.variants.map((variant) => <div className="content-experiment-variant" key={variant.variant_key}>
      <strong>Versão {variant.variant_key}{experiment.leader === variant.variant_key ? simulated ? ' · maior taxa simulada' : ' · maior taxa observada de ativos' : ''}</strong><p>{variant.caption}</p>
      <div>
        <span>Impressões<strong>{number(variant.impressions)}</strong></span>
        <span>Cliques<strong>{number(variant.clicks)}</strong></span>
        <span>Downloads<strong>{number(variant.downloads)}</strong></span>
        <span>Cadastros<strong>{number(variant.signups)}</strong></span>
        <span>Usuários ativos<strong>{number(variant.active_users)}</strong></span>
        <span>Cliques / impressões<strong>{percent(variant.click_rate)}</strong></span>
        <span>Downloads / cliques<strong>{percent(variant.download_rate)}</strong></span>
        <span>Cadastros / downloads<strong>{percent(variant.signup_rate)}</strong></span>
        <span>Ativos / cadastros<strong>{percent(variant.activation_rate)}</strong></span>
        <span>Ativos / impressões<strong>{percent(variant.active_user_rate)}</strong></span>
      </div>
    </div>)}</div>
    <form className="experiment-results-form" onSubmit={saveResults}>
      <h4>Resultados observados por versão</h4>
      <label className="form-label experiment-source-toggle"><input type="checkbox" name="is_simulated" defaultChecked={simulated} /> Estes resultados são demonstrativos/simulados</label>
      {['impressions', 'clicks', 'downloads', 'signups', 'active_users'].map((field) => <div className="form-two-col" key={field}>
        {experiment.variants.map((variant) => <label className="form-label" key={variant.variant_key}>{({ impressions: 'Impressões', clicks: 'Cliques', downloads: 'Downloads', signups: 'Cadastros', active_users: 'Usuários ativos' })[field]} · {variant.variant_key}<input type="number" min="0" step="1" name={`${variant.variant_key}_${field}`} defaultValue={variant[field]} required /></label>)}
      </div>)}
      {error && <div className="form-alert" role="alert">{error}</div>}
      {success && <div className="success-alert" role="status">{success}</div>}
      <button className="button button-outline" disabled={saving}>{saving ? 'Salvando...' : 'Salvar métricas observadas'}</button>
    </form>
  </article>
}
