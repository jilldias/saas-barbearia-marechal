import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { X } from 'lucide-react'

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-3" aria-label="Marechal Barbearia">
      <img src="/assets/marechal-logo.png" alt="Marechal Barbearia" className={compact ? 'h-12 w-12 object-contain' : 'h-16 w-16 object-contain'} />
      {!compact && <div><div className="font-serif text-xl tracking-[0.06em] text-white">MARECHAL</div><div className="-mt-1 font-serif text-sm italic text-[#d7b46a]">Barbearia</div></div>}
    </Link>
  )
}
export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return <div className="fixed inset-0 z-50 grid place-items-center bg-black/75 p-4 backdrop-blur-sm"><div className="relative max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-sm bg-[#f6f2e8] p-6 text-[#171717] md:p-8"><button onClick={onClose} className="absolute right-4 top-4 grid size-9 place-items-center rounded-full bg-white" aria-label="Fechar"><X size={18} /></button>{title && <><p className="text-xs font-bold uppercase tracking-[0.25em] text-[#9f7b37]">Marechal Barbearia</p><h2 className="mb-6 mt-2 font-serif text-3xl">{title}</h2></>}{children}</div></div>
}
export function EmptyState({ children }: { children: string }) {
  return <p className="rounded-sm border border-dashed border-[#d6d1c5] bg-white p-8 text-center text-sm text-[#777]">{children}</p>
}
export function LightboxImage({ src, alt, className = '' }: { src: string; alt: string; className?: string }) {
  const [open, setOpen] = useState(false)
  return <>
    <button type="button" onClick={() => setOpen(true)} className={`block overflow-hidden ${className}`} aria-label={`Ampliar imagem: ${alt}`}>
      <img src={src} alt={alt} className="h-full w-full object-cover" />
    </button>
    {open && <div className="fixed inset-0 z-[70] grid place-items-center bg-black/90 p-5" role="dialog" aria-modal="true" onClick={() => setOpen(false)}><button type="button" onClick={() => setOpen(false)} className="absolute right-5 top-5 text-white" aria-label="Fechar"><X size={28} /></button><img src={src} alt={alt} className="max-h-[90vh] max-w-full object-contain" /></div>}
  </>
}
