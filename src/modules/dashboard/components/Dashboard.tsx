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
    ['Faturamento recebido hoje', formatCurrency(todayRevenue), DollarSign],
    ['Clientes cadastrados', String(customers.length), Users],
    ['Pedidos em aberto', String(pendingOrders), ShoppingCart],
  ] as const
  const upcoming = appointments.filter((item) => new Date(item.startsAt).getTime() >= dashboardNow.getTime() && !['cancelled', 'completed'].includes(item.dbStatus)).slice(0, 5)
  const monthlyRevenue = dashboardMonthDates.map((date) => payments
    .filter((item) => item.status === 'paid' && new Date(item.createdAt).getFullYear() === date.getFullYear() && new Date(item.createdAt).getMonth() === date.getMonth())
    .reduce((sum, item) => sum + item.amount, 0))
  const maxRevenue = Math.max(...monthlyRevenue, 1)

  return <>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{cards.map(([label, value, Icon]) => <div key={label} className="rounded-sm border border-[#dedacb] bg-white p-5"><div className="flex items-start justify-between"><div><p className="text-sm text-[#777]">{label}</p><strong className="mt-3 block font-serif text-3xl">{value}</strong></div><Icon className="text-[#9f7b37]" size={21} /></div></div>)}</div>
    <div className="mt-5 grid gap-5 xl:grid-cols-[1.6fr_1fr]">
      <div className="rounded-sm border border-[#dedacb] bg-white p-5"><h3 className="font-serif text-xl">Faturamento recebido — últimos 6 meses</h3>{payments.length === 0 ? <p className="mt-6 text-sm text-[#777]">Nenhum pagamento registrado no banco.</p> : <><div className="mt-8 flex h-48 items-end gap-3">{monthlyRevenue.map((amount, index) => <div key={`${dashboardMonthDates[index].getFullYear()}-${dashboardMonthDates[index].getMonth()}`} title={formatCurrency(amount)} className="flex-1 bg-[#d7b46a]" style={{ height: `${Math.max(amount / maxRevenue * 100, 2)}%` }} />)}</div><div className="mt-3 flex justify-between text-xs text-[#999]">{dashboardMonthDates.map((date) => <span key={date.toISOString()}>{date.toLocaleDateString('pt-BR', { month: 'short' })}</span>)}</div></>}</div>
      <div className="rounded-sm border border-[#dedacb] bg-white p-5"><h3 className="font-serif text-xl">Próximos atendimentos</h3>{upcoming.length === 0 ? <p className="mt-5 text-sm text-[#777]">Nenhum agendamento futuro encontrado.</p> : <div className="mt-5 space-y-3">{upcoming.map((item) => <div key={item.id} className="flex items-center justify-between border-b border-[#eee] pb-3"><div><strong className="text-sm">{item.customer}</strong><p className="mt-1 text-xs text-[#777]">{item.service} · {item.date}</p></div><span className="text-sm font-bold text-[#9f7b37]">{item.time}</span></div>)}</div>}</div>
    </div>
  </>
}
