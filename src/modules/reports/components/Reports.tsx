import type { Appointment, Product } from '../../../shared/types'

export function Reports({ appointments, products }: { appointments: Appointment[]; products: Product[] }) {
  const counts = appointments.reduce<Record<string, number>>((result, item) => {
    result[item.service] = (result[item.service] ?? 0) + 1
    return result
  }, {})
  const topServices = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 5)
  const lowStock = products.filter((item) => item.active && item.stock <= 5)
  return <div className="grid gap-5 md:grid-cols-2"><div className="rounded-sm border border-[#dedacb] bg-white p-5"><h3 className="font-serif text-xl">Serviços mais agendados</h3>{topServices.length === 0 ? <p className="mt-5 text-sm text-[#777]">Sem agendamentos para gerar relatório.</p> : topServices.map(([name, value]) => <div key={name} className="mt-5"><div className="flex justify-between text-sm"><span>{name}</span><strong>{value}</strong></div></div>)}</div><div className="rounded-sm border border-[#dedacb] bg-white p-5"><h3 className="font-serif text-xl">Estoque baixo</h3>{lowStock.length === 0 ? <p className="mt-5 text-sm text-[#777]">Nenhum produto ativo com estoque baixo.</p> : lowStock.map((product) => <div key={product.id} className="mt-4 flex justify-between text-sm"><span>{product.name}</span><strong>{product.stock} un.</strong></div>)}</div></div>
}
