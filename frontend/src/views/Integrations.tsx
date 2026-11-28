import { ArrowRight, FileSpreadsheet, Github, Plug } from 'lucide-react'
import { PageTitle } from '../components/ui'
import { integrations } from '../workspace/navigation'
import type { WorkspaceData } from '../types'
export default function Integrations({ data }: { data: WorkspaceData }) {
  return <>
    <PageTitle title="Connect the evidence." subtitle="Repository inventory and declared dependency topology are separate sources. Choose the supported workflow you need." />
    <div className="integration-catalog">{integrations.filter(item => item.state === 'Available').map(item => <article className="integration-entry" key={item.id}>
      {item.id === 'github' ? <Github size={32} /> : <FileSpreadsheet size={32} />}
      <div><span className="integration-category">{item.category}</span><h2>{item.name}</h2><p>{item.description}</p>{item.id === 'workbook' && <small>{data.summary.components} components · {data.summary.dependencies} dependencies · {data.summary.source_name}</small>}</div>
      {'href' in item && <a className="button primary" href={item.href}>{item.action}<ArrowRight size={16} /></a>}
    </article>)}</div>
    <section className="planned-integrations"><h2>Requires backend support</h2><p className="scope-note">These connectors are not available yet. Existing repository signals do not establish runtime relationships.</p>{integrations.filter(item => item.state !== 'Available').map(item => <div className="planned-integration" key={item.id}><Plug size={20} /><div><h3>{item.name}</h3><p>{item.description}</p></div><span>Planned</span></div>)}</section>
    <p className="scope-note">This is a connector catalog, not an administrator role. Organization settings, invitations and permission management require backend authorization support.</p>
  </>
}
