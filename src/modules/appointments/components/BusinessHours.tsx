import { useState } from 'react'
import { Modal } from '../../../shared/components'
import { weekdays } from '../../../shared/constants'
import type { BusinessHour } from '../../../shared/types'

export function BusinessHours({ hours, configured, professionalConfigured, onSave }: {
  hours: BusinessHour[]
  configured: boolean
  professionalConfigured: boolean
  onSave: (hours: BusinessHour[]) => Promise<boolean>
}) {
  const [draftHours, setDraftHours] = useState(hours)
  const [confirming, setConfirming] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const changes = draftHours.filter((hour) => {
    const current = hours.find((item) => item.weekday === hour.weekday)
    return !current || current.active !== hour.active || current.opensAt !== hour.opensAt || current.closesAt !== hour.closesAt
  })

  function updateHour(weekday: number, patch: Partial<BusinessHour>) {
    setDraftHours((current) => current.map((hour) => hour.weekday === weekday ? { ...hour, ...patch } : hour))
    setSaved(false)
  }

  async function confirmSchedule() {
    setSaving(true)
    const didSave = await onSave(draftHours)
    setSaving(false)
    setConfirming(false)
    setSaved(didSave)
  }

  return <>
    <form onSubmit={(event) => { event.preventDefault(); setConfirming(true) }} className="max-w-3xl rounded-sm border border-[#dedacb] bg-white p-6">
      <h2 className="font-serif text-xl">Horários de funcionamento</h2>
      <p className="mt-1 text-sm text-[#777]">Edite a grade e revise as alterações antes de publicá-las na agenda dos clientes.</p>
      {!professionalConfigured && <p role="alert" className="mt-4 border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">Nenhum profissional ativo foi encontrado. Execute as migrations do Supabase para configurar o profissional inicial.</p>}
      {!configured && professionalConfigured && <p className="mt-4 border border-blue-200 bg-blue-50 p-3 text-sm text-blue-800">Sugestão não publicada: segunda a sexta, das 09:00 às 20:00; sábado e domingo fechados. Revise e confirme para disponibilizar os horários aos clientes.</p>}
      {saved && <p role="status" className="mt-4 border border-green-200 bg-green-50 p-3 text-sm text-green-800">Horários atualizados. A agenda dos clientes já usa esta grade.</p>}
      <div className="mt-5 space-y-3">{draftHours.map((hour) => <div key={hour.weekday} className="grid items-center gap-3 border-b border-[#eee] pb-3 sm:grid-cols-[1fr_1fr_1fr_1fr]">
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={hour.active} disabled={!professionalConfigured} onChange={(event) => updateHour(hour.weekday, { active: event.target.checked })} />{weekdays[hour.weekday]}</label>
        <label className="text-xs text-[#777]">Abre<input type="time" value={hour.opensAt} disabled={!professionalConfigured} onChange={(event) => updateHour(hour.weekday, { opensAt: event.target.value })} className="mt-1 w-full border px-2 py-2 text-sm text-[#171922] disabled:opacity-50" /></label>
        <label className="text-xs text-[#777]">Fecha<input type="time" value={hour.closesAt} disabled={!professionalConfigured} onChange={(event) => updateHour(hour.weekday, { closesAt: event.target.value })} className="mt-1 w-full border px-2 py-2 text-sm text-[#171922] disabled:opacity-50" /></label>
      </div>)}</div>
      <button type="submit" disabled={!professionalConfigured || (configured && changes.length === 0)} className="mt-5 bg-[#171922] px-6 py-3 font-bold text-white disabled:cursor-not-allowed disabled:opacity-50">Revisar alteração</button>
    </form>
    {confirming && <Modal title="Confirmar alteração de horário" onClose={() => setConfirming(false)}>
      <p className="text-sm text-[#555]">Ao confirmar, esta grade passa a definir os horários que os clientes podem agendar.</p>
      <div className="mt-4 max-h-64 space-y-2 overflow-y-auto">{(configured ? changes : draftHours).map((hour) => <div key={hour.weekday} className="flex justify-between border-b border-[#ddd5c6] py-2 text-sm"><strong>{weekdays[hour.weekday]}</strong><span>{hour.active ? `${hour.opensAt}–${hour.closesAt}` : 'Fechado'}</span></div>)}</div>
      <div className="mt-6 flex justify-end gap-3"><button type="button" onClick={() => setConfirming(false)} className="border border-[#bbb] px-4 py-3 text-sm">Voltar e revisar</button><button type="button" disabled={saving} onClick={() => void confirmSchedule()} className="bg-[#d7b46a] px-4 py-3 text-sm font-bold text-black disabled:opacity-50">{saving ? 'Salvando...' : 'Confirmar e publicar'}</button></div>
    </Modal>}
  </>
}
