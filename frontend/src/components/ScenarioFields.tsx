import { useState } from 'react'
import { scenarioFromPractice } from '../api'
import type { ChangeType, Scenario, Urgency, WorkspaceData } from '../types'
import { Field } from './ui'

export const blankScenario: Scenario = { component_id: '', change_type: 'Unavailable', urgency: 'Planned', description: '' }

export default function ScenarioFields({ data, scenario, onChange, id, textId = false, showDescription = true }:
  { data: WorkspaceData; scenario: Scenario; onChange: (scenario: Scenario) => void; id: string; textId?: boolean; showDescription?: boolean }) {
  const [preset, setPreset] = useState('')
  const options = data.topology.components
  function choose(value: string) {
    setPreset(value)
    const practice = data.practices.find(item => item.change_id === value)
    onChange(practice ? scenarioFromPractice(practice) : { ...scenario, description: '' })
  }
  function patch(update: Partial<Scenario>) {
    setPreset('')
    onChange({ ...scenario, ...update })
  }
  const matching = data.practices.filter(item => item.component_id === scenario.component_id &&
    item.change_type === scenario.change_type && item.urgency === scenario.urgency &&
    item.description === scenario.description)
  const displayedPreset = matching.find(item => item.change_id === preset)?.change_id ||
    (matching.length === 1 ? matching[0].change_id : '')

  return <>
    <Field title="Practice scenario">
      <select value={displayedPreset} onChange={event => choose(event.target.value)}>
        <option value="">Custom change</option>
        {data.practices.map(change => <option key={change.change_id} value={change.change_id}>
          {change.change_id} · {change.component_id} · {change.change_type}
        </option>)}
      </select>
    </Field>
    <Field title={textId ? 'Component ID' : 'Component'}>
      {textId ? <>
        <input list={id} maxLength={100} value={scenario.component_id} onChange={event => patch({ component_id: event.target.value })} placeholder="Enter a component ID" />
        <datalist id={id}>{options.map(item => <option key={item.component_id} value={item.component_id}>{item.name}</option>)}</datalist>
      </> : <select value={scenario.component_id} onChange={event => patch({ component_id: event.target.value })} required>
        <option value="">Select a component</option>{options.map(item =>
          <option key={item.component_id} value={item.component_id}>{item.component_id} · {item.name}</option>)}
      </select>}
    </Field>
    <div className="form-row">
      <Field title="Change type"><select value={scenario.change_type} onChange={event => patch({ change_type: event.target.value as ChangeType })}>
        {data.summary.change_types.map(type => <option key={type}>{type}</option>)}
      </select></Field>
      <Field title="Urgency"><select value={scenario.urgency} onChange={event => patch({ urgency: event.target.value as Urgency })}>
        {data.summary.urgencies.map(urgency => <option key={urgency}>{urgency}</option>)}
      </select></Field>
    </div>
    {showDescription && <Field title="Description">
      <textarea rows={3} maxLength={500} placeholder="Describe the proposed change" value={scenario.description}
        onChange={event => patch({ description: event.target.value })} />
    </Field>}
  </>
}
