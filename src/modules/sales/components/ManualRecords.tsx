import { useState, type FormEvent } from 'react'
import { EmptyState } from '../../../shared/components'
import { formatCurrency } from '../../../shared/format'
import type { Product, Service } from '../../../shared/types'

export function ManualRecords({ services, products, onCreateService, onCreateSale }: {
  services: Service[]
  products: Product[]
  onCreateService: (form: FormData) => Promise<boolean>
  onCreateSale: (form: FormData) => Promise<boolean>
}) {
  const [recordType, setRecordType] = useState<'service' | 'sale'>('service')
  const [serviceId, setServiceId] = useState('')
  const [amount, setAmount] = useState('')
  const [quantities, setQuantities] = useState<Record<string, number>>({})
  const availableServices = services.filter((service) => service.active)
  const availableProducts = products.filter((product) => product.active && product.stock > 0)
  const selectedService = availableServices.find((service) => String(service.id) === serviceId) ?? availableServices[0]
  const items = Object.entries(quantities)
    .filter(([, quantity]) => quantity > 0)
    .map(([productId, quantity]) => ({ product_id: productId, quantity }))
  const [currentDateTime] = useState(() => new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date()).replace(' ', 'T'))

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const saved = recordType === 'service'
      ? await onCreateService(new FormData(form))
      : await onCreateSale(new FormData(form))
    if (saved) {
      form.reset()
      setQuantities({})
      setAmount(selectedService ? String(selectedService.price) : '')
    }
  }

  return <section className="max-w-3xl">
    <div className="mb-5"><h2 className="font-serif text-xl">Lançamento manual</h2><p className="mt-1 text-sm text-[#777]">Registre atendimentos já realizados e vendas presenciais no Supabase.</p></div>
    <div className="mb-4 flex gap-2"><button type="button" onClick={() => setRecordType('service')} className={`px-4 py-2 text-sm font-bold ${recordType === 'service' ? 'bg-[#171922] text-white' : 'border bg-white'}`}>Atendimento</button><button type="button" onClick={() => setRecordType('sale')} className={`px-4 py-2 text-sm font-bold ${recordType === 'sale' ? 'bg-[#171922] text-white' : 'border bg-white'}`}>Venda</button></div>
    <form onSubmit={submit} className="grid gap-4 rounded-sm border border-[#dedacb] bg-white p-5 sm:grid-cols-2">
      <label className="text-sm">Nome completo<input name="customer_name" required minLength={3} className="mt-1 w-full border px-3 py-2" /></label>
      <label className="text-sm">Telefone<input name="customer_phone" required type="tel" className="mt-1 w-full border px-3 py-2" /></label>
      <label className="text-sm sm:col-span-2">E-mail (opcional)<input name="customer_email" type="email" className="mt-1 w-full border px-3 py-2" /></label>
      {recordType === 'service' ? <>
        <label className="text-sm sm:col-span-2">Serviço<select name="service_id" required value={String(selectedService?.id ?? '')} onChange={(event) => { setServiceId(event.target.value); setAmount(String(availableServices.find((service) => String(service.id) === event.target.value)?.price ?? '')) }} className="mt-1 w-full border px-3 py-2"><option value="">Selecione</option>{availableServices.map((service) => <option key={service.id} value={service.id}>{service.name} · {formatCurrency(service.price)}</option>)}</select></label>
        <label className="text-sm">Data e hora do atendimento<input name="starts_at" type="datetime-local" required defaultValue={currentDateTime} className="mt-1 w-full border px-3 py-2" /></label>
        <label className="text-sm">Valor recebido (R$)<input name="amount" type="number" min="0" step="0.01" required value={amount || String(selectedService?.price ?? '')} onChange={(event) => setAmount(event.target.value)} className="mt-1 w-full border px-3 py-2" /></label>
      </> : <div className="sm:col-span-2">
        <p className="mb-2 text-sm">Produtos e quantidades</p>
        {availableProducts.length === 0 ? <EmptyState>Nenhum produto ativo com estoque disponível.</EmptyState> : <div className="space-y-2">{availableProducts.map((product) => <label key={product.id} className="flex items-center justify-between gap-3 border-b py-2 text-sm"><span>{product.name} · {formatCurrency(product.price)} <span className="text-[#777]">({product.stock} em estoque)</span></span><input type="number" min="0" max={product.stock} value={quantities[String(product.id)] ?? 0} onChange={(event) => setQuantities((current) => ({ ...current, [String(product.id)]: Number(event.target.value) }))} className="w-20 border px-2 py-1" aria-label={`Quantidade de ${product.name}`} /></label>)}</div>}
        <input type="hidden" name="items" value={JSON.stringify(items)} />
      </div>}
      <label className="text-sm sm:col-span-2">Forma de pagamento<select name="payment_method" required className="mt-1 w-full border px-3 py-2"><option value="pix">Pix</option><option value="cash">Dinheiro</option><option value="debit_card">Cartão de débito</option><option value="credit_card">Cartão de crédito</option><option value="other">Outro</option></select></label>
      <button disabled={recordType === 'service' ? availableServices.length === 0 : items.length === 0} className="bg-[#d7b46a] px-4 py-3 font-bold disabled:cursor-not-allowed disabled:opacity-50 sm:col-span-2">Registrar {recordType === 'service' ? 'atendimento' : 'venda'}</button>
    </form>
  </section>
}
