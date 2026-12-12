import { useState, type FormEvent } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { EmptyState, LightboxImage } from '../../../shared/components'
import type { PortfolioItem } from '../../../shared/types'

export function PortfolioManager({ items, onCreate, onUpdate, onDelete, onMove }: {
  items: PortfolioItem[]
  onCreate: (form: FormData) => Promise<boolean>
  onUpdate: (item: PortfolioItem, form: FormData) => Promise<boolean>
  onDelete: (item: PortfolioItem) => void
  onMove: (item: PortfolioItem, direction: -1 | 1) => void
}) {
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<string | null>(null)
  async function submitNew(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (await onCreate(new FormData(event.currentTarget))) setAdding(false)
  }
  async function submitEdit(event: FormEvent<HTMLFormElement>, item: PortfolioItem) {
    event.preventDefault()
    if (await onUpdate(item, new FormData(event.currentTarget))) setEditing(null)
  }
  const orderedItems = [...items].sort((a, b) => a.sortOrder - b.sortOrder)

  return <section>
    <div className="mb-5 flex items-center justify-between"><div><h2 className="font-serif text-xl">Portfólio</h2><p className="mt-1 text-sm text-[#777]">Fotos armazenadas no Supabase Storage.</p></div><button onClick={() => setAdding(!adding)} className="flex items-center gap-2 bg-[#171922] px-4 py-3 text-sm font-bold text-white"><Plus size={16} /> Adicionar foto</button></div>
    {adding && <form onSubmit={submitNew} className="mb-5 grid gap-3 rounded-sm border border-[#dedacb] bg-white p-5"><label className="text-sm">Imagem (JPG, PNG ou WEBP; até 5 MB)<input name="image" type="file" accept="image/jpeg,image/png,image/webp" required className="mt-1 block w-full border px-3 py-2" /></label><input name="description" placeholder="Descrição" className="border px-3 py-2" /><input name="original_url" type="url" placeholder="Link da publicação original (opcional)" className="border px-3 py-2" /><button className="bg-[#d7b46a] px-4 py-3 font-bold">Salvar foto</button></form>}
    {orderedItems.length === 0 ? <EmptyState>Nenhuma foto cadastrada no portfólio.</EmptyState> : <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{orderedItems.map((item, index) => <article key={item.id} className="rounded-sm border border-[#dedacb] bg-white p-4"><LightboxImage src={item.imageUrl} alt={item.description || 'Foto do portfólio'} className="aspect-square w-full" /><div className="mt-3 flex items-center justify-between"><span className={`text-xs ${item.active ? 'text-green-700' : 'text-[#777]'}`}>{item.active ? 'Publicado' : 'Oculto'}</span><div className="flex gap-2"><button disabled={index === 0} onClick={() => onMove(item, -1)} className="border px-2 disabled:opacity-30" aria-label="Mover para cima">↑</button><button disabled={index === orderedItems.length - 1} onClick={() => onMove(item, 1)} className="border px-2 disabled:opacity-30" aria-label="Mover para baixo">↓</button><button onClick={() => onDelete(item)} className="text-red-700" aria-label="Remover foto"><Trash2 size={16} /></button></div></div>{editing === item.id ? <form onSubmit={(event) => submitEdit(event, item)} className="mt-3 grid gap-2"><input name="description" defaultValue={item.description} placeholder="Descrição" className="border px-3 py-2 text-sm" /><input name="original_url" type="url" defaultValue={item.originalUrl} placeholder="Link original" className="border px-3 py-2 text-sm" /><label className="flex items-center gap-2 text-sm"><input name="active" type="checkbox" defaultChecked={item.active} /> Publicado</label><button className="bg-[#171922] py-2 text-sm font-bold text-white">Salvar edição</button></form> : <><p className="mt-2 text-sm">{item.description}</p><button onClick={() => setEditing(item.id)} className="mt-2 text-sm font-bold text-[#9f7b37]">Editar descrição e publicação</button></>}</article>)}</div>}
  </section>
}
