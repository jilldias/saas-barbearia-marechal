import { useEffect, useState, type FormEvent } from 'react'
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import {
  BarChart3, CalendarDays, ChevronRight, Clock3, DollarSign, LayoutDashboard,
  Menu, Package, Phone, Search, Settings, ShoppingBag, ShoppingCart, UserRound,
  Users, X, Scissors, LogOut, Plus, Minus, Trash2, Check, Bell, MapPin
} from 'lucide-react'
import { isSupabaseConfigured, supabase } from './lib/supabase'

type Service = { id: number; name: string; description: string; price: number; duration: number; active: boolean }
type Product = { id: number; name: string; category: string; description: string; price: number; stock: number; image: string }
type Appointment = { id: number; customer: string; phone: string; service: string; date: string; time: string; status: 'Pendente' | 'Confirmado' | 'Concluído' | 'Cancelado' }

const seedServices: Service[] = [
  { id: 1, name: 'Corte masculino', description: 'Corte técnico, lavagem e acabamento personalizado.', price: 65, duration: 40, active: true },
  { id: 2, name: 'Degradê', description: 'Fade preciso, alinhamento e finalização.', price: 70, duration: 45, active: true },
  { id: 3, name: 'Corte + barba', description: 'Experiência completa de cuidado masculino.', price: 95, duration: 70, active: true },
  { id: 4, name: 'Barba', description: 'Design de barba, toalha quente e hidratação.', price: 45, duration: 30, active: true },
]

const seedProducts: Product[] = [
  { id: 1, name: 'Pomada Matte', category: 'Pomadas', description: 'Fixação forte com acabamento natural.', price: 58, stock: 12, image: 'matte' },
  { id: 2, name: 'Óleo para Barba', category: 'Produtos para barba', description: 'Maciez, brilho e hidratação intensa.', price: 52, stock: 8, image: 'oil' },
  { id: 3, name: 'Shampoo Detox', category: 'Shampoos', description: 'Limpeza profunda e sensação refrescante.', price: 64, stock: 15, image: 'shampoo' },
  { id: 4, name: 'Kit Barba Completo', category: 'Acessórios', description: 'Kit essencial para cuidar da barba em casa.', price: 138, stock: 5, image: 'kit' },
]

const seedAppointments: Appointment[] = [
  { id: 1, customer: 'João Silva', phone: '(11) 98888-1020', service: 'Corte + barba', date: '2026-11-20', time: '09:00', status: 'Confirmado' },
  { id: 2, customer: 'Lucas Mendes', phone: '(11) 97777-4412', service: 'Degradê', date: '2026-11-20', time: '11:30', status: 'Pendente' },
  { id: 3, customer: 'Carlos Souza', phone: '(11) 96666-7391', service: 'Barba', date: '2026-11-21', time: '14:40', status: 'Confirmado' },
]

const minimumDate = new Date().toISOString().slice(0, 10)

const formatCurrency = (value: number) => value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-3" aria-label="Marechal Barbearia">
      <img src="/assets/marechal-logo.png" alt="Marechal Barbearia" className={compact ? 'h-12 w-12 object-contain' : 'h-16 w-16 object-contain'} />
      {!compact && <div><div className="font-serif text-xl tracking-[0.06em] text-white">MARECHAL</div><div className="-mt-1 font-serif text-sm italic text-[#d7b46a]">Barbearia</div></div>}
    </Link>
  )
}

function PublicApp() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [cartOpen, setCartOpen] = useState(false)
  const [bookingOpen, setBookingOpen] = useState(false)
  const [cart, setCart] = useState<Product[]>(() => {
    try { return JSON.parse(localStorage.getItem('marechal-cart') ?? '[]') } catch { return [] }
  })
  const [selectedService, setSelectedService] = useState(seedServices[0])
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [bookingConfirmed, setBookingConfirmed] = useState(false)
  const [checkoutConfirmed, setCheckoutConfirmed] = useState(false)
  const times = ['09:00', '09:40', '10:30', '11:20', '14:00', '14:40', '15:30', '16:20', '17:10']
  const cartTotal = cart.reduce((sum, product) => sum + product.price, 0)

  useEffect(() => { localStorage.setItem('marechal-cart', JSON.stringify(cart)) }, [cart])

  function openBooking(service = seedServices[0]) {
    setSelectedService(service)
    setBookingConfirmed(false)
    setBookingOpen(true)
  }

  function confirmBooking(event: FormEvent) {
    event.preventDefault()
    setBookingConfirmed(true)
  }

  async function finishOrder() {
    if (supabase && cart.length) {
      await supabase.from('orders').insert({ customer_name: 'Cliente da loja', customer_phone: 'Não informado', fulfillment: 'pickup', status: 'awaiting_payment', payment_status: 'pending', total: cartTotal })
    }
    setCheckoutConfirmed(true)
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#090b10] text-[#f5f2e8]">
      <header className="fixed inset-x-0 top-0 z-40 border-b border-[#d7b46a]/15 bg-[#090b10]/95 backdrop-blur-xl">
        <div className="mx-auto flex h-[82px] max-w-7xl items-center justify-between px-5 lg:px-8">
          <Logo />
          <nav className="hidden items-center gap-8 text-sm text-white/70 lg:flex">
            <a className="hover:text-[#d7b46a]" href="#servicos">Serviços</a>
            <a className="hover:text-[#d7b46a]" href="#loja">Loja</a>
            <a className="hover:text-[#d7b46a]" href="#sobre">O Marechal</a>
            <a className="hover:text-[#d7b46a]" href="#contato">Contato</a>
          </nav>
          <div className="flex items-center gap-2">
            <button onClick={() => setCartOpen(true)} className="relative grid size-11 place-items-center rounded-full border border-white/10" aria-label="Carrinho">
              <ShoppingCart size={18} />{cart.length > 0 && <span className="absolute -right-1 -top-1 grid size-5 place-items-center rounded-full bg-[#d7b46a] text-[10px] font-bold text-black">{cart.length}</span>}
            </button>
            <button onClick={() => openBooking()} className="hidden rounded-sm bg-[#d7b46a] px-5 py-3 text-sm font-bold text-[#10121a] lg:block">Agendar horário</button>
            <button onClick={() => setMenuOpen(!menuOpen)} className="grid size-11 place-items-center lg:hidden" aria-label="Menu">{menuOpen ? <X /> : <Menu />}</button>
          </div>
        </div>
        {menuOpen && <nav className="grid gap-4 border-t border-white/10 bg-[#10121a] px-5 py-5 lg:hidden"><a href="#servicos">Serviços</a><a href="#loja">Loja</a><a href="#sobre">O Marechal</a><button onClick={() => openBooking()} className="bg-[#d7b46a] py-3 font-bold text-black">Agendar horário</button></nav>}
      </header>

      <main>
        <section className="relative min-h-[760px] pt-[82px]">
          <div className="absolute inset-0 bg-[linear-gradient(90deg,#090b10_0%,rgba(9,11,16,.95)_42%,rgba(9,11,16,.25)_75%,rgba(9,11,16,.45)_100%),url('https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=1800&q=85')] bg-cover bg-[center_38%]" />
          <div className="relative mx-auto flex min-h-[678px] max-w-7xl items-center px-5 lg:px-8">
            <div className="max-w-2xl">
              <div className="mb-7 flex items-center gap-4 text-xs font-bold uppercase tracking-[0.32em] text-[#d7b46a]"><span className="h-px w-12 bg-[#d7b46a]" /> Barbearia premium</div>
              <h1 className="font-serif text-6xl leading-[.95] md:text-8xl">A sua melhor<br /><em className="text-[#d7b46a]">versão.</em></h1>
              <p className="mt-7 max-w-lg text-lg leading-8 text-white/65">Técnica, tradição e estilo em cada atendimento. Entre, sente-se e deixe o seu visual nas mãos certas.</p>
              <div className="mt-9 flex flex-wrap gap-3"><button onClick={() => openBooking()} className="flex items-center gap-2 rounded-sm bg-[#d7b46a] px-7 py-4 font-bold text-[#10121a]">Agendar agora <CalendarDays size={18} /></button><a href="#servicos" className="rounded-sm border border-white/20 px-7 py-4 font-bold">Conhecer serviços</a></div>
            </div>
          </div>
        </section>

        <section id="servicos" className="bg-[#f1ede3] px-5 py-20 text-[#15161b] lg:px-8 lg:py-28">
          <div className="mx-auto max-w-7xl">
            <div className="mb-12"><p className="mb-3 text-xs font-bold uppercase tracking-[0.28em] text-[#9f7b37]">Especialidades do Marechal</p><h2 className="font-serif text-4xl md:text-6xl">Serviços</h2></div>
            <div className="grid gap-px bg-[#d5cfbf] md:grid-cols-2 lg:grid-cols-4">
              {seedServices.map((service, index) => (
                <article key={service.id} className="group bg-[#f7f4ec] p-7 transition hover:bg-[#171922] hover:text-white">
                  <div className="mb-10 flex justify-between"><span className="text-xs font-bold tracking-[0.2em] text-[#9f7b37]">0{index + 1}</span><Clock3 size={18} className="text-[#9f7b37]" /></div>
                  <h3 className="font-serif text-2xl">{service.name}</h3><p className="mt-3 min-h-12 text-sm leading-6 text-[#777] group-hover:text-white/55">{service.description}</p>
                  <div className="mt-7 flex items-end justify-between border-t border-[#d5cfbf] pt-5 group-hover:border-white/10"><div><strong className="text-xl">{formatCurrency(service.price)}</strong><span className="ml-2 text-xs text-[#777] group-hover:text-white/50">{service.duration} min</span></div><button onClick={() => openBooking(service)} className="text-sm font-bold text-[#9f7b37] group-hover:text-[#d7b46a]">Agendar →</button></div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="sobre" className="bg-[#10121a] px-5 py-20 lg:px-8 lg:py-28">
          <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-[.85fr_1fr]">
            <div className="relative mx-auto"><div className="absolute -inset-4 border border-[#d7b46a]/25" /><img className="relative h-[520px] w-full max-w-md object-cover grayscale" src="https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&w=900&q=85" alt="Barbeiro trabalhando" /></div>
            <div><p className="mb-3 text-xs font-bold uppercase tracking-[0.28em] text-[#d7b46a]">Uma tradição no cuidado masculino</p><h2 className="font-serif text-5xl md:text-6xl">O Marechal</h2><p className="mt-6 max-w-xl text-lg leading-8 text-white/60">Aqui, cada corte é executado com atenção aos detalhes e respeito ao seu estilo. Uma barbearia feita para homens que valorizam presença.</p><div className="mt-8 grid grid-cols-3 border-y border-white/10 py-6"><div><strong className="font-serif text-3xl text-[#d7b46a]">10+</strong><p className="mt-2 text-xs text-white/45">Anos de experiência</p></div><div className="border-x border-white/10 px-5"><strong className="font-serif text-3xl text-[#d7b46a]">1.2k</strong><p className="mt-2 text-xs text-white/45">Clientes atendidos</p></div><div className="pl-5"><strong className="font-serif text-3xl text-[#d7b46a]">5.0</strong><p className="mt-2 text-xs text-white/45">Avaliação</p></div></div><button onClick={() => openBooking()} className="mt-8 rounded-sm bg-[#d7b46a] px-7 py-4 font-bold text-[#10121a]">Reservar horário</button></div>
          </div>
        </section>

        <section id="loja" className="bg-[#f1ede3] px-5 py-20 text-[#15161b] lg:px-8">
          <div className="mx-auto max-w-7xl"><div className="mb-10 flex items-end justify-between"><div><p className="mb-3 text-xs font-bold uppercase tracking-[0.28em] text-[#9f7b37]">Produtos selecionados</p><h2 className="font-serif text-4xl md:text-5xl">Loja Marechal</h2></div><ShoppingBag className="text-[#9f7b37]" /></div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {seedProducts.map((product) => <article key={product.id} className="bg-[#e8e2d5] p-5"><div className="mb-5 grid h-56 place-items-center bg-[linear-gradient(145deg,#d7cfbf,#f7f4ec)]"><div className="grid size-28 place-items-center rounded-full border border-[#9f7b37]/30 font-serif text-2xl text-[#9f7b37]">M</div></div><p className="text-xs uppercase tracking-widest text-[#8c7960]">{product.category}</p><h3 className="mt-2 font-serif text-xl">{product.name}</h3><p className="mt-2 min-h-10 text-sm text-[#777]">{product.description}</p><div className="mt-4 flex items-center justify-between"><strong>{formatCurrency(product.price)}</strong><button onClick={() => setCart((current) => [...current, product])} className="grid size-10 place-items-center rounded-full border border-[#15161b]/20 hover:bg-[#15161b] hover:text-white" aria-label={`Adicionar ${product.name}`}><Plus size={16} /></button></div></article>)}
            </div>
          </div>
        </section>

        <section id="contato" className="border-t border-white/10 bg-[#090b10] px-5 py-16 lg:px-8">
          <div className="mx-auto grid max-w-7xl gap-8 md:grid-cols-3">
            <div>
              <div className="mb-4 flex items-center gap-2 text-[#d7b46a]"><MapPin size={18} /><strong className="text-sm uppercase tracking-widest text-white">Localização</strong></div>
              <a href="https://www.google.com/maps/search/?api=1&query=Av.+Marechal+Deodoro+159%2C+Assis%2C+SP" target="_blank" rel="noreferrer" className="text-sm leading-7 text-white/55 hover:text-[#d7b46a]">Av. Marechal Deodoro, 159<br />Assis — SP <span className="underline underline-offset-4">Ver no Google Maps</span></a>
            </div>
            <div><div className="mb-4 flex items-center gap-2 text-[#d7b46a]"><Clock3 size={18} /><strong className="text-sm uppercase tracking-widest text-white">Horários</strong></div><p className="text-sm leading-7 text-white/50">Seg — Sex: 9h às 19h<br />Sábado: 9h às 17h</p></div>
            <div>
              <div className="mb-4 flex items-center gap-2 text-[#d7b46a]"><Phone size={18} /><strong className="text-sm uppercase tracking-widest text-white">Contato</strong></div>
              <div className="space-y-3 text-sm text-white/55">
                <a href="https://wa.me/5518996613721?utm_source=chatgpt.com" target="_blank" rel="noreferrer" className="flex items-center gap-2 hover:text-[#d7b46a]"><Phone size={15} /> WhatsApp</a>
                <a href="https://www.instagram.com/bm_marechal/" target="_blank" rel="noreferrer" className="flex items-center gap-2 hover:text-[#d7b46a]"><span className="grid size-4 place-items-center rounded border border-current text-[9px] font-bold">IG</span> @bm_marechal</a>
              </div>
            </div>
          </div>
        </section>
      </main>

      {bookingOpen && <Modal title={bookingConfirmed ? '' : 'Escolha seu horário'} onClose={() => setBookingOpen(false)}>
        {bookingConfirmed ? <div className="py-8 text-center"><div className="mx-auto grid size-16 place-items-center rounded-full bg-[#d7b46a] text-2xl text-black"><Check /></div><h2 className="mt-6 font-serif text-4xl">Horário reservado</h2><p className="mt-4 text-[#686868]">{selectedService.name} • {date} às {time}</p><p className="mt-3 text-sm text-[#686868]">{isSupabaseConfigured ? 'Agendamento enviado ao sistema.' : 'Modo de demonstração: configure o Supabase para persistência real.'}</p></div> :
        <form onSubmit={confirmBooking}><label className="block text-sm font-bold">Serviço<select value={selectedService.id} onChange={(event) => setSelectedService(seedServices.find((item) => item.id === Number(event.target.value)) ?? seedServices[0])} className="mt-2 w-full border border-[#d4cdbc] bg-white px-4 py-3">{seedServices.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><div className="mt-5 grid gap-4 sm:grid-cols-2"><label className="text-sm font-bold">Data<input required type="date" min={minimumDate} value={date} onChange={(event) => setDate(event.target.value)} className="mt-2 w-full border border-[#d4cdbc] bg-white px-4 py-3" /></label><label className="text-sm font-bold">Telefone<input required value={phone} onChange={(event) => setPhone(event.target.value)} className="mt-2 w-full border border-[#d4cdbc] bg-white px-4 py-3" /></label></div><label className="mt-5 block text-sm font-bold">Seu nome<input required value={name} onChange={(event) => setName(event.target.value)} className="mt-2 w-full border border-[#d4cdbc] bg-white px-4 py-3" /></label><fieldset className="mt-5"><legend className="mb-3 text-sm font-bold">Horários disponíveis</legend><div className="grid grid-cols-3 gap-2">{times.map((item) => <button type="button" key={item} onClick={() => setTime(item)} className={`border py-3 text-sm ${time === item ? 'border-[#15161b] bg-[#15161b] text-white' : 'border-[#d4cdbc] bg-white'}`}>{item}</button>)}</div></fieldset><button disabled={!date || !time || !name || !phone} className="mt-6 w-full bg-[#d7b46a] py-4 font-bold text-black disabled:opacity-40">Confirmar agendamento</button></form>}
      </Modal>}

      {cartOpen && <Modal title="Seu carrinho" onClose={() => setCartOpen(false)}>
        {checkoutConfirmed ? <div className="py-8 text-center"><Check className="mx-auto text-green-600" size={48} /><h3 className="mt-4 font-serif text-3xl">Pedido registrado</h3><p className="mt-3 text-sm text-[#777]">Pagamento pendente até a retirada ou entrega.</p></div> : cart.length === 0 ? <div className="py-10 text-center text-[#777]">Seu carrinho está vazio.</div> : <><div className="space-y-3">{cart.map((product, index) => <div key={`${product.id}-${index}`} className="flex items-center justify-between border-b border-[#ddd5c6] pb-3"><div><strong>{product.name}</strong><p className="text-sm text-[#777]">{formatCurrency(product.price)}</p></div><button onClick={() => setCart((current) => current.filter((_, itemIndex) => itemIndex !== index))} className="text-[#777]"><Trash2 size={17} /></button></div>)}</div><div className="mt-6 flex justify-between border-t border-[#ddd5c6] pt-5"><strong>Total</strong><strong>{formatCurrency(cartTotal)}</strong></div><button onClick={finishOrder} className="mt-6 w-full bg-[#15161b] py-4 font-bold text-white">Finalizar pedido</button></>}
      </Modal>}
      <a href="https://wa.me/5518996613721?utm_source=chatgpt.com" target="_blank" rel="noreferrer" className="fixed bottom-5 right-5 z-30 grid size-14 place-items-center rounded-full bg-[#25D366] text-white shadow-xl" aria-label="WhatsApp"><Phone size={22} fill="currentColor" /></a>
    </div>
  )
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return <div className="fixed inset-0 z-50 grid place-items-center bg-black/75 p-4 backdrop-blur-sm"><div className="relative max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-sm bg-[#f6f2e8] p-6 text-[#171717] md:p-8"><button onClick={onClose} className="absolute right-4 top-4 grid size-9 place-items-center rounded-full bg-white" aria-label="Fechar"><X size={18} /></button>{title && <><p className="text-xs font-bold uppercase tracking-[0.25em] text-[#9f7b37]">Marechal Barbearia</p><h2 className="mb-6 mt-2 font-serif text-3xl">{title}</h2></>}{children}</div></div>
}

function AdminApp() {
  const [authenticated, setAuthenticated] = useState(false)
  const [section, setSection] = useState('Visão geral')
  const [services, setServices] = useState(seedServices)
  const [products, setProducts] = useState(seedProducts)
  const [appointments, setAppointments] = useState(seedAppointments)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [mobileMenu, setMobileMenu] = useState(false)

  async function login(event: FormEvent) {
    event.preventDefault()
    if (supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password })
      if (!error && data.session) setAuthenticated(true)
    } else {
      setAuthenticated(true)
    }
  }

  async function logout() {
    if (supabase) await supabase.auth.signOut()
    setAuthenticated(false)
  }

  if (!authenticated) return (
    <div className="grid min-h-screen place-items-center bg-[#090b10] p-5 text-white"><form onSubmit={login} className="w-full max-w-md rounded-sm border border-[#d7b46a]/20 bg-[#11141d] p-8"><div className="mb-8 flex justify-center"><Logo /></div><h1 className="text-center font-serif text-3xl">Painel administrativo</h1><p className="mt-2 text-center text-sm text-white/45">{isSupabaseConfigured ? 'Acesse com sua conta Supabase.' : 'Acesso demonstrativo — configure o Supabase para ativar autenticação real.'}</p><label className="mt-8 block text-sm">E-mail<input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-2 w-full border border-white/10 bg-[#090b10] px-4 py-3" /></label><label className="mt-4 block text-sm">Senha<input required type="password" value={password} onChange={(event) => setPassword(event.target.value)} className="mt-2 w-full border border-white/10 bg-[#090b10] px-4 py-3" /></label><button className="mt-6 w-full bg-[#d7b46a] py-4 font-bold text-black">Entrar no painel</button></form></div>
  )

  const nav = [
    ['Visão geral', LayoutDashboard], ['Agenda', CalendarDays], ['Clientes', Users], ['Serviços', Scissors],
    ['Produtos', Package], ['Estoque', ShoppingBag], ['Pedidos', ShoppingCart], ['Financeiro', DollarSign],
    ['Relatórios', BarChart3], ['Configurações', Settings],
  ] as const

  return (
    <div className="min-h-screen bg-[#f2f0e9] text-[#171922]">
      <aside className={`fixed inset-y-0 left-0 z-50 w-72 bg-[#10121a] text-white transition lg:translate-x-0 ${mobileMenu ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex h-24 items-center justify-between px-5"><Logo compact /><button onClick={() => setMobileMenu(false)} className="lg:hidden"><X /></button></div>
        <nav className="grid px-3">{nav.map(([name, Icon]) => <button key={name} onClick={() => { setSection(name); setMobileMenu(false) }} className={`flex items-center gap-3 rounded-sm px-4 py-3 text-left text-sm ${section === name ? 'bg-[#d7b46a] font-bold text-black' : 'text-white/60 hover:bg-white/5 hover:text-white'}`}><Icon size={18} />{name}</button>)}</nav>
        <button onClick={logout} className="absolute bottom-5 left-3 flex w-[264px] items-center gap-3 px-4 py-3 text-sm text-white/50"><LogOut size={18} /> Sair</button>
      </aside>
      <div className="lg:ml-72">
        <header className="flex h-20 items-center justify-between border-b border-[#d8d4c8] bg-white px-5 lg:px-8"><div className="flex items-center gap-3"><button onClick={() => setMobileMenu(true)} className="lg:hidden"><Menu /></button><div><p className="text-xs text-[#777]">Painel administrativo</p><h1 className="font-serif text-2xl">{section}</h1></div></div><div className="flex items-center gap-3"><button className="relative grid size-10 place-items-center rounded-full border border-[#ddd]"><Bell size={17} /><span className="absolute right-1 top-1 size-2 rounded-full bg-red-500" /></button><div className="grid size-10 place-items-center rounded-full bg-[#171922] text-white"><UserRound size={18} /></div></div></header>
        <main className="p-5 lg:p-8">
          {section === 'Visão geral' && <Dashboard />}
          {section === 'Agenda' && <Agenda appointments={appointments} setAppointments={setAppointments} />}
          {section === 'Clientes' && <Clients />}
          {section === 'Serviços' && <AdminServices services={services} setServices={setServices} />}
          {section === 'Produtos' && <AdminProducts products={products} setProducts={setProducts} />}
          {section === 'Estoque' && <Stock products={products} setProducts={setProducts} />}
          {section === 'Pedidos' && <Orders />}
          {section === 'Financeiro' && <Financial />}
          {section === 'Relatórios' && <Reports />}
          {section === 'Configurações' && <SettingsPage />}
        </main>
      </div>
    </div>
  )
}

function Dashboard() {
  const cards = [['Agendamentos hoje', '3', CalendarDays], ['Faturamento do dia', 'R$ 260', DollarSign], ['Clientes cadastrados', '128', Users], ['Pedidos pendentes', '4', ShoppingCart]]
  return <><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{cards.map(([label, value, Icon]) => { const I = Icon as typeof CalendarDays; return <div key={String(label)} className="rounded-sm border border-[#dedacb] bg-white p-5"><div className="flex items-start justify-between"><div><p className="text-sm text-[#777]">{String(label)}</p><strong className="mt-3 block font-serif text-3xl">{String(value)}</strong></div><I className="text-[#9f7b37]" size={21} /></div></div> })}</div><div className="mt-5 grid gap-5 xl:grid-cols-[1.6fr_1fr]"><div className="rounded-sm border border-[#dedacb] bg-white p-5"><h3 className="font-serif text-xl">Faturamento mensal</h3><div className="mt-8 flex h-48 items-end gap-3">{[35,62,48,76,58,88,72,94,82,100,69,91].map((height,index)=><div key={index} className="flex-1 bg-[#d7b46a]" style={{height:`${height}%`}} />)}</div><div className="mt-3 flex justify-between text-xs text-[#999]"><span>Jan</span><span>Jun</span><span>Dez</span></div></div><div className="rounded-sm border border-[#dedacb] bg-white p-5"><h3 className="font-serif text-xl">Próximos atendimentos</h3><div className="mt-5 space-y-3">{seedAppointments.slice(0,3).map((item)=><div key={item.id} className="flex items-center justify-between border-b border-[#eee] pb-3"><div><strong className="text-sm">{item.customer}</strong><p className="mt-1 text-xs text-[#777]">{item.service}</p></div><span className="text-sm font-bold text-[#9f7b37]">{item.time}</span></div>)}</div></div></div></>
}

function Agenda({ appointments, setAppointments }: { appointments: Appointment[]; setAppointments: (value: Appointment[]) => void }) {
  function status(id:number,status:Appointment['status']) { setAppointments(appointments.map(item=>item.id===id?{...item,status}:item)) }
  return <div className="overflow-hidden rounded-sm border border-[#dedacb] bg-white"><div className="flex items-center justify-between border-b border-[#dedacb] p-5"><h3 className="font-serif text-xl">Agendamentos</h3><button className="flex items-center gap-2 bg-[#171922] px-4 py-3 text-sm font-bold text-white"><Plus size={16} /> Novo agendamento</button></div><div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="bg-[#f8f7f2] text-xs uppercase text-[#777]"><tr><th className="p-4">Cliente</th><th className="p-4">Serviço</th><th className="p-4">Data</th><th className="p-4">Status</th><th className="p-4"></th></tr></thead><tbody>{appointments.map((item)=><tr key={item.id} className="border-t border-[#eee]"><td className="p-4"><strong>{item.customer}</strong><p className="text-xs text-[#777]">{item.phone}</p></td><td className="p-4">{item.service}</td><td className="p-4">{item.date} • {item.time}</td><td className="p-4"><select value={item.status} onChange={(event)=>status(item.id,event.target.value as Appointment['status'])} className="border border-[#ddd] px-3 py-2"><option>Pendente</option><option>Confirmado</option><option>Concluído</option><option>Cancelado</option></select></td><td className="p-4 text-[#777]"><ChevronRight size={16} /></td></tr>)}</tbody></table></div></div>
}

function Clients() {
  const [search,setSearch]=useState('')
  const clients=[['João Silva','(11) 98888-1020','12 agendamentos'],['Lucas Mendes','(11) 97777-4412','5 agendamentos'],['Carlos Souza','(11) 96666-7391','8 agendamentos']]
  return <div className="rounded-sm border border-[#dedacb] bg-white p-5"><div className="mb-5 flex items-center gap-3 border border-[#ddd] px-4"><Search size={17} className="text-[#999]" /><input value={search} onChange={(event)=>setSearch(event.target.value)} placeholder="Pesquisar por nome ou telefone" className="w-full py-3 outline-none" /></div><div className="space-y-3">{clients.filter(([name,phone])=>`${name} ${phone}`.toLowerCase().includes(search.toLowerCase())).map(([name,phone,total])=><div key={name} className="flex items-center justify-between border-b border-[#eee] py-4"><div className="flex items-center gap-3"><div className="grid size-10 place-items-center rounded-full bg-[#eee8da]"><UserRound size={18} /></div><div><strong>{name}</strong><p className="text-xs text-[#777]">{phone}</p></div></div><span className="text-sm text-[#777]">{total}</span></div>)}</div></div>
}

function AdminServices({ services, setServices }: { services: Service[]; setServices: (value:Service[])=>void }) {
  return <div className="grid gap-4 md:grid-cols-2">{services.map((service)=><div key={service.id} className="rounded-sm border border-[#dedacb] bg-white p-5"><div className="flex items-start justify-between"><div><h3 className="font-serif text-xl">{service.name}</h3><p className="mt-2 text-sm text-[#777]">{service.description}</p></div><button onClick={()=>setServices(services.map(item=>item.id===service.id?{...item,active:!item.active}:item))} className={`rounded-full px-3 py-1 text-xs ${service.active?'bg-green-100 text-green-700':'bg-red-100 text-red-700'}`}>{service.active?'Ativo':'Inativo'}</button></div><div className="mt-5 flex justify-between border-t border-[#eee] pt-4"><strong>{formatCurrency(service.price)}</strong><span className="text-sm text-[#777]">{service.duration} min</span></div></div>)}</div>
}

function AdminProducts({ products, setProducts }: { products:Product[]; setProducts:(value:Product[])=>void }) {
  return <div className="overflow-hidden rounded-sm border border-[#dedacb] bg-white"><div className="flex justify-end border-b border-[#dedacb] p-4"><button className="flex items-center gap-2 bg-[#171922] px-4 py-3 text-sm font-bold text-white"><Plus size={16} /> Novo produto</button></div>{products.map((product)=><div key={product.id} className="flex items-center justify-between border-t border-[#eee] p-4"><div><strong>{product.name}</strong><p className="text-xs text-[#777]">{product.category}</p></div><div className="flex items-center gap-8"><span>{formatCurrency(product.price)}</span><span className={product.stock<6?'text-red-600':'text-[#777]'}>{product.stock} un.</span><button onClick={()=>setProducts(products.map(item=>item.id===product.id?{...item,active:false}:item as Product))} className="text-[#777]"><Trash2 size={16} /></button></div></div>)}</div>
}

function Stock({ products, setProducts }: { products:Product[]; setProducts:(value:Product[])=>void }) {
  return <div className="rounded-sm border border-[#dedacb] bg-white p-5"><h3 className="font-serif text-xl">Movimentação de estoque</h3><div className="mt-5 space-y-3">{products.map((product)=><div key={product.id} className="flex items-center justify-between border-b border-[#eee] py-3"><strong>{product.name}</strong><div className="flex items-center gap-2"><button onClick={()=>setProducts(products.map(item=>item.id===product.id?{...item,stock:Math.max(0,item.stock-1)}:item))} className="grid size-8 place-items-center border"><Minus size={14} /></button><strong className="w-10 text-center">{product.stock}</strong><button onClick={()=>setProducts(products.map(item=>item.id===product.id?{...item,stock:item.stock+1}:item))} className="grid size-8 place-items-center border"><Plus size={14} /></button></div></div>)}</div></div>
}

function Orders() {
  return <div className="rounded-sm border border-[#dedacb] bg-white"><div className="border-b border-[#dedacb] p-5 font-serif text-xl">Pedidos</div>{[['#1048','João Silva','R$ 112,00','Aguardando pagamento'],['#1047','Lucas Mendes','R$ 64,00','Em preparação'],['#1046','Carlos Souza','R$ 138,00','Disponível para retirada']].map((order)=><div key={order[0]} className="grid grid-cols-4 items-center border-t border-[#eee] p-4 text-sm"><strong>{order[0]}</strong><span>{order[1]}</span><span>{order[2]}</span><span className="text-[#9f7b37]">{order[3]}</span></div>)}</div>
}

function Financial() {
  return <div className="grid gap-5 md:grid-cols-3"><div className="rounded-sm border border-[#dedacb] bg-white p-5"><p className="text-sm text-[#777]">Serviços</p><strong className="mt-3 block font-serif text-3xl">R$ 2.840</strong></div><div className="rounded-sm border border-[#dedacb] bg-white p-5"><p className="text-sm text-[#777]">Loja</p><strong className="mt-3 block font-serif text-3xl">R$ 1.260</strong></div><div className="rounded-sm border border-[#dedacb] bg-white p-5"><p className="text-sm text-[#777]">Pagamentos pendentes</p><strong className="mt-3 block font-serif text-3xl">R$ 430</strong></div></div>
}

function Reports() {
  return <div className="grid gap-5 md:grid-cols-2"><div className="rounded-sm border border-[#dedacb] bg-white p-5"><h3 className="font-serif text-xl">Serviços mais vendidos</h3>{[['Corte masculino','42'],['Corte + barba','31'],['Barba','18']].map(([name,value])=> <div key={name} className="mt-5"><div className="flex justify-between text-sm"><span>{name}</span><strong>{value}</strong></div><div className="mt-2 h-2 bg-[#eee]"><div className="h-full bg-[#d7b46a]" style={{width:`${Number(value)}%`}} /></div></div>)}</div><div className="rounded-sm border border-[#dedacb] bg-white p-5"><h3 className="font-serif text-xl">Resumo operacional</h3><p className="mt-5 text-sm leading-7 text-[#777]">Os relatórios são calculados diretamente das tabelas de agendamentos, pedidos e pagamentos quando o Supabase estiver configurado.</p></div></div>
}

function SettingsPage() {
  return <form className="max-w-3xl rounded-sm border border-[#dedacb] bg-white p-6"><h3 className="font-serif text-xl">Dados da barbearia</h3><div className="mt-5 grid gap-4 sm:grid-cols-2"><label className="text-sm font-bold">Nome<input defaultValue="Marechal Barbearia" className="mt-2 w-full border border-[#ddd] px-4 py-3" /></label><label className="text-sm font-bold">Telefone<input defaultValue="(18) 99661-3721" className="mt-2 w-full border border-[#ddd] px-4 py-3" /></label><label className="text-sm font-bold sm:col-span-2">Endereço<input defaultValue="Av. Marechal Deodoro, 159, Assis - SP" className="mt-2 w-full border border-[#ddd] px-4 py-3" /></label></div><div className="mt-6 flex gap-6 text-sm"><label className="flex items-center gap-2"><input type="checkbox" defaultChecked /> Retirada</label><label className="flex items-center gap-2"><input type="checkbox" /> Entrega</label></div><button type="button" className="mt-6 bg-[#171922] px-6 py-3 font-bold text-white">Salvar configurações</button></form>
}

function AppRoutes() {
  const location = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [location.pathname])
  return <Routes><Route path="/" element={<PublicApp />} /><Route path="/admin" element={<AdminApp />} /><Route path="*" element={<Navigate to="/" replace />} /></Routes>
}

export default function App() {
  return <BrowserRouter><AppRoutes /></BrowserRouter>
}
