import { useState, type FormEvent } from 'react'
import { Search, UserRound, X } from 'lucide-react'
import { EmptyState } from '../../../shared/components'
import { formatCurrency } from '../../../shared/format'
import type { Appointment, Customer, OrderItemRecord, OrderRecord, PaymentRecord } from '../../../shared/types'

export function Clients({ customers, appointments, orders, orderItems, payments, onUpdate }: {
  customers: Customer[]
  appointments: Appointment[]
  orders: OrderRecord[]
  orderItems: OrderItemRecord[]
  payments: PaymentRecord[]
  onUpdate: (customer: Customer, form: FormData) => Promise<boolean>
}) {
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<Customer | null>(null)
  const [editing, setEditing] = useState(false)
  const filtered = customers.filter((customer) => `${customer.name} ${customer.phone}`.toLowerCase().includes(search.toLowerCase()))
  const completedFor = (customer: Customer) => appointments.filter((item) => item.customerId === customer.id && item.dbStatus === 'completed')
  const paidPaymentsFor = (customer: Customer) => payments.filter((item) => item.customerId === customer.id && item.status === 'paid')
  const paidItemsFor = (customer: Customer) => orderItems.filter((item) => item.customerId === customer.id && item.paymentStatus === 'paid')
  const paidOrdersFor = (customer: Customer) => orders.filter((item) => item.customerId === customer.id && item.paymentStatus === 'paid')

  async function submitEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (selected && await onUpdate(selected, new FormData(event.currentTarget))) setEditing(false)
  }

  return <>
    <div className="rounded-sm border border-[#dedacb] bg-white p-5">
      <div className="mb-5 flex items-center gap-3 border border-[#ddd] px-4"><Search size={17} className="text-[#999]" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Pesquisar por nome ou telefone" className="w-full py-3 outline-none" /></div>
      {filtered.length === 0 ? <EmptyState>{customers.length ? 'Nenhum cliente corresponde à pesquisa.' : 'Nenhum cliente cadastrado no Supabase.'}</EmptyState> : <div className="space-y-3">{filtered.map((customer) => {
        const visits = completedFor(customer)
        const purchases = paidItemsFor(customer)
        const cuts = visits.filter((item) => (item.serviceCategory || item.service).toLowerCase().includes('corte')).length
        const lastVisit = visits.reduce<string | null>((latest, item) => !latest || item.startsAt > latest ? item.startsAt : latest, null)
        return <button key={customer.id} onClick={() => { setSelected(customer); setEditing(false) }} className="grid w-full gap-3 border-b border-[#eee] py-4 text-left sm:grid-cols-[1.4fr_repeat(4,1fr)] sm:items-center"><div className="flex items-center gap-3"><div className="grid size-10 place-items-center rounded-full bg-[#eee8da]"><UserRound size={18} /></div><div><strong>{customer.name}</strong><p className="text-xs text-[#777]">{customer.phone}</p></div></div><div><p className="text-xs text-[#777]">Cortes</p><strong>{cuts}</strong></div><div><p className="text-xs text-[#777]">Outros serviços</p><strong>{visits.length - cuts}</strong></div><div><p className="text-xs text-[#777]">Produtos comprados</p><strong>{purchases.reduce((sum, item) => sum + item.quantity, 0)}</strong></div><div><p className="text-xs text-[#777]">Último atendimento</p><strong className="text-xs">{lastVisit ? new Date(lastVisit).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' }) : '—'}</strong></div></button>
      })}</div>}
    </div>
    {selected && <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4" role="dialog" aria-modal="true"><div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-sm bg-white p-6"><div className="flex justify-between"><div><p className="text-xs uppercase tracking-widest text-[#9f7b37]">Ficha do cliente</p><h2 className="mt-1 font-serif text-3xl">{selected.name}</h2></div><button onClick={() => setSelected(null)} aria-label="Fechar"><X /></button></div>
      <p className="mt-3 text-sm text-[#777]">{selected.phone}{selected.email ? ` · ${selected.email}` : ''} · Cadastro: {new Date(selected.createdAt).toLocaleDateString('pt-BR')}</p>
      {editing ? <form onSubmit={submitEdit} className="mt-5 grid gap-3 sm:grid-cols-2"><label className="text-sm">Nome completo<input name="name" required defaultValue={selected.name} className="mt-1 w-full border px-3 py-2" /></label><label className="text-sm">Telefone<input name="phone" required defaultValue={selected.phone} className="mt-1 w-full border px-3 py-2" /></label><label className="text-sm">E-mail<input name="email" type="email" defaultValue={selected.email ?? ''} className="mt-1 w-full border px-3 py-2" /></label><label className="text-sm sm:col-span-2">Observações<textarea name="notes" defaultValue={selected.notes} className="mt-1 w-full border px-3 py-2" /></label><button className="bg-[#171922] px-4 py-3 font-bold text-white sm:col-span-2">Salvar dados</button></form> : <button onClick={() => setEditing(true)} className="mt-4 text-sm font-bold text-[#9f7b37]">Editar cadastro</button>}
      {!editing && <div className="mt-6 grid gap-3 sm:grid-cols-3">{[
        ['Atendimentos concluídos', completedFor(selected).length],
        ['Produtos pagos', paidItemsFor(selected).reduce((sum, item) => sum + item.quantity, 0)],
        ['Total gasto', formatCurrency(paidPaymentsFor(selected).reduce((sum, item) => sum + item.amount, 0))],
      ].map(([label, value]) => <div key={String(label)} className="border bg-[#faf9f5] p-4"><p className="text-xs text-[#777]">{String(label)}</p><strong className="mt-2 block">{String(value)}</strong></div>)}</div>}
      {!editing && <div className="mt-6"><h3 className="font-serif text-xl">Histórico de atendimentos</h3>{completedFor(selected).length === 0 ? <p className="mt-3 text-sm text-[#777]">Nenhum atendimento concluído.</p> : completedFor(selected).map((visit) => <div key={visit.id} className="flex justify-between border-b py-3 text-sm"><span>{visit.service} · {visit.date}</span><strong>{formatCurrency(visit.price)}</strong></div>)}
      <h3 className="mt-6 font-serif text-xl">Compras pagas</h3>{paidOrdersFor(selected).length === 0 ? <p className="mt-3 text-sm text-[#777]">Nenhuma compra paga.</p> : paidOrdersFor(selected).map((order) => <div key={order.id} className="flex justify-between border-b py-3 text-sm"><span>Pedido {order.id.slice(0, 8)} · {new Date(order.createdAt).toLocaleDateString('pt-BR')}</span><strong>{formatCurrency(order.total)}</strong></div>)}
      <p className="mt-5 whitespace-pre-wrap text-sm text-[#777]">{selected.notes}</p></div>}
    </div></div>}
  </>
}
