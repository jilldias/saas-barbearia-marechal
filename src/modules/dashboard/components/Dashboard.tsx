import { useMemo } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { CalendarDays, DollarSign, ShoppingCart, Users } from 'lucide-react'
import { dashboardMonthDates, dashboardNow } from '../../../shared/constants'
import { formatCurrency } from '../../../shared/format'
import type { Appointment, Customer, OrderRecord, PaymentRecord } from '../../../shared/types'

export function Dashboard({ appointments, customers, orders, payments }: { appointments: Appointment[]; customers: Customer[]; orders: OrderRecord[]; payments: PaymentRecord[] }) {
  const dateInSaoPaulo = (date: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(date)
  const today = dateInSaoPaulo(dashboardNow)
  const todayAppointments = appointments.filter((item) => dateInSaoPaulo(new Date(item.startsAt)) === today && !['cancelled', 'completed'].includes(item.dbStatus))
  const todayRevenue = payments.filter((item) => item.status === 'paid' && dateInSaoPaulo(new Date(item.createdAt)) === today).reduce((sum, item) => sum + item.amount, 0)
  const pendingOrders = orders.filter((item) => ['awaiting_payment', 'paid', 'preparing', 'ready_for_pickup', 'shipped'].includes(item.status)).length
  const cards = [
    ['Agendamentos hoje', String(todayAppointments.length), CalendarDays],
    ['Recebido hoje', formatCurrency(todayRevenue), DollarSign],
    ['Clientes cadastrados', String(customers.length), Users],
    ['Pedidos em aberto', String(pendingOrders), ShoppingCart],
  ] as const
  const upcoming = appointments.filter((item) => new Date(item.startsAt).getTime() >= dashboardNow.getTime() && !['cancelled', 'completed'].includes(item.dbStatus)).sort((a, b) => a.startsAt.localeCompare(b.startsAt)).slice(0, 5)
  const revenue = useMemo(() => dashboardMonthDates.map((date) => ({
    period: date.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''),
    total: payments.filter((item) => item.status === 'paid' && new Date(item.createdAt).getFullYear() === date.getFullYear() && new Date(item.createdAt).getMonth() === date.getMonth()).reduce((sum, item) => sum + item.amount, 0),
  })), [payments])
  const statuses = [
    ['Pendentes', appointments.filter((item) => item.dbStatus === 'pending').length, '#b88c3d'],
    ['Confirmados', appointments.filter((item) => item.dbStatus === 'confirmed').length, '#56718b'],
    ['Concluídos', appointments.filter((item) => item.dbStatus === 'completed').length, '#536b54'],
    ['Cancelados', appointments.filter((item) => item.dbStatus === 'cancelled').length, '#a65d55'],
    ['Não compareceram', appointments.filter((item) => item.dbStatus === 'no_show').length, '#777777'],
  ] as const
  return <>
    <div className="mb-6"><p className="text-sm text-[#777]">Resumo da operação · {dashboardNow.toLocaleDateString('pt-BR', { dateStyle: 'long', timeZone: 'America/Sao_Paulo' })}</p><h2 className="mt-1 font-serif text-3xl">Visão geral</h2></div>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{cards.map(([label, value, Icon]) => <div key={label} className="rounded-xl border border-[#e5e1d8] bg-white p-5 shadow-sm"><div className="flex items-start justify-between"><div><p className="text-sm text-[#777]">{label}</p><strong className="mt-3 block font-serif text-3xl">{value}</strong></div><span className="grid size-10 place-items-center rounded-lg bg-[#f4eedf] text-[#9f7b37]"><Icon size={20} /></span></div></div>)}</div>
    <div className="mt-5 grid gap-5 xl:grid-cols-[1.6fr_1fr]">
      <section className="rounded-xl border border-[#e5e1d8] bg-white p-5 shadow-sm"><div className="flex flex-wrap items-end justify-between gap-2"><div><h3 className="font-serif text-xl">Faturamento recebido</h3><p className="mt-1 text-xs text-[#888]">Pagamentos confirmados · últimos 6 meses</p></div><span className="text-xs text-[#888]">{formatCurrency(revenue.reduce((sum, item) => sum + item.total, 0))} no período</span></div>{revenue.every((item) => item.total === 0) ? <p className="mt-8 text-sm text-[#777]">Nenhum pagamento recebido no período.</p> : <div className="mt-5 h-64 w-full"><ResponsiveContainer width="100%" height="100%"><BarChart data={revenue} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}><CartesianGrid vertical={false} stroke="#eeeae2" /><XAxis dataKey="period" axisLine={false} tickLine={false} tick={{ fill: '#888', fontSize: 12 }} /><YAxis width={52} axisLine={false} tickLine={false} tick={{ fill: '#888', fontSize: 11 }} tickFormatter={(value: number) => `R$${value}`} /><Tooltip formatter={(value) => formatCurrency(Number(value))} labelStyle={{ color: '#222' }} /><Bar dataKey="total" name="Recebido" fill="#b88c3d" radius={[5, 5, 0, 0]} maxBarSize={44} /></BarChart></ResponsiveContainer></div>}</section>
      <section className="rounded-xl border border-[#e5e1d8] bg-white p-5 shadow-sm"><h3 className="font-serif text-xl">Agendamentos por status</h3><p className="mt-1 text-xs text-[#888]">Todos os registros carregados</p><div className="mt-6 space-y-5">{statuses.map(([label, value, color]) => { const total = Math.max(appointments.length, 1); return <div key={label}><div className="mb-2 flex justify-between text-sm"><span>{label}</span><strong>{value}</strong></div><div className="h-2 overflow-hidden rounded-full bg-[#f0eee8]"><div className="h-full rounded-full" style={{ width: `${value / total * 100}%`, backgroundColor: color }} /></div></div> })}</div><p className="mt-6 border-t border-[#eeeae2] pt-4 text-xs text-[#888]">Total: {appointments.length} agendamentos</p></section>
    </div>
    <section className="mt-5 rounded-xl border border-[#e5e1d8] bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><div><h3 className="font-serif text-xl">Próximos atendimentos</h3><p className="mt-1 text-xs text-[#888]">Agenda futura · horários locais</p></div><CalendarDays size={19} className="text-[#9f7b37]" /></div>{upcoming.length === 0 ? <p className="mt-5 text-sm text-[#777]">Nenhum agendamento futuro encontrado.</p> : <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">{upcoming.map((item) => <div key={item.id} className="flex items-center justify-between rounded-lg bg-[#f8f7f3] p-4"><div><strong className="text-sm">{item.customer}</strong><p className="mt-1 text-xs text-[#777]">{item.service} · {item.date}</p></div><span className="ml-3 rounded-md bg-white px-3 py-2 text-sm font-bold text-[#9f7b37]">{item.time}</span></div>)}</div>}</section>
  </>
}
