import { Minus, Plus } from 'lucide-react'
import { EmptyState } from '../../../shared/components'
import type { Product } from '../../../shared/types'

export function Stock({ products, onChange }: { products: Product[]; onChange: (product: Product, delta: number) => void }) {
  const activeProducts = products.filter((product) => product.active)
  if (activeProducts.length === 0) return <EmptyState>Nenhum produto ativo para movimentação de estoque.</EmptyState>
  return <div className="rounded-sm border border-[#dedacb] bg-white p-5"><h3 className="font-serif text-xl">Movimentação de estoque</h3><div className="mt-5 space-y-3">{activeProducts.map((product) => <div key={product.id} className="flex items-center justify-between border-b border-[#eee] py-3"><strong>{product.name}</strong><div className="flex items-center gap-2"><button disabled={product.stock <= 0} onClick={() => onChange(product, -1)} className="grid size-8 place-items-center border disabled:opacity-40"><Minus size={14} /></button><strong className="w-10 text-center">{product.stock}</strong><button onClick={() => onChange(product, 1)} className="grid size-8 place-items-center border"><Plus size={14} /></button></div></div>)}</div></div>
}
