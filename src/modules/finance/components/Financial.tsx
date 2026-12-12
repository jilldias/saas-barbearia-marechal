import { useState } from 'react'
import { EmptyState } from '../../../shared/components'
import { formatCurrency } from '../../../shared/format'
import type { PaymentRecord } from '../../../shared/types'

export function Financial({ payments }: { payments: PaymentRecord[] }) {
  const [period, setPeriod] = useState<'day' | 'week' | 'month'>('month')
  const [now] = useState(() => new Date())
  const todayParts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now)
  const part = (type: Intl.DateTimeFormatPartTypes) => Number(todayParts.find((item) => item.type === type)?.value)
  const year = part('year')
  const month = part('month')
  const day = part('day')
  const today = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
  const start = new Date(Date.UTC(year, month - 1, period === 'month' ? 1 : day))
  if (period === 'week') start.setUTCDate(start.getUTCDate() - ((start.getUTCDay() + 6) % 7))
  const startDate = `${start.getUTCFullYear()}-${String(start.getUTCMonth() + 1).padStart(2, '0')}-${String(start.getUTCDate()).padStart(2, '0')}`
  const periodPayments = payments.filter((item) => {
    const date = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date(item.createdAt))
    return date >= startDate && date <= today
  })
  const received = periodPayments.filter((item) => item.status === 'paid')
  const services = received.filter((item) => item.appointmentId).reduce((sum, item) => sum + item.amount, 0)
  const store = received.filter((item) => item.orderId).reduce((sum, item) => sum + item.amount, 0)
  const refunded = periodPayments.filter((item) => item.status === 'refunded').reduce((sum, item) => sum + item.amount, 0)
  const pending = periodPayments.filter((item) => item.status === 'pending').reduce((sum, item) => sum + item.amount, 0)
  const values = [
    ['Serviços recebidos', services],
    ['Loja recebida', store],
    ['Estornos', refunded],
    ['Recebido líquido', services + store - refunded],
    ['Pagamentos pendentes', pending],
  ] as const
  const periodLabel = period === 'day' ? 'Hoje' : period === 'week' ? 'Esta semana' : 'Este mês'
  return <>
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h2 className="font-serif text-xl">Resumo financeiro · {periodLabel}</h2><select value={period} onChange={(event) => setPeriod(event.target.value as typeof period)} aria-label="Período financeiro" className="border border-[#ddd] bg-white px-3 py-2 text-sm"><option value="day">Hoje</option><option value="week">Esta semana</option><option value="month">Este mês</option></select></div>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">{values.map(([label, amount]) => <div key={label} className="rounded-sm border border-[#dedacb] bg-white p-5"><p className="text-sm text-[#777]">{label}</p><strong className="mt-3 block font-serif text-2xl">{formatCurrency(amount)}</strong></div>)}</div>
    {periodPayments.length === 0 && <div className="mt-5"><EmptyState>Nenhuma transação registrada neste período.</EmptyState></div>}
  </>
}
