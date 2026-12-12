import { useEffect, useState, type FormEvent } from 'react'
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import {
  BarChart3, CalendarDays, Clock3, DollarSign, LayoutDashboard,
  Menu, Package, Phone, Search, Settings, ShoppingBag, ShoppingCart, UserRound,
  Users, X, Scissors, LogOut, Plus, Minus, Trash2, Check, Bell, MapPin, Images
} from 'lucide-react'
import { isSupabaseConfigured, supabase } from './lib/supabase'
import { mediaPathFromPublicUrl, removeMedia, uploadMedia } from './lib/storage'

type Service = { id: string | number; name: string; description: string; price: number; duration: number; active: boolean; imageUrl?: string; category?: string }
type Product = { id: string | number; name: string; category: string; description: string; price: number; stock: number; image: string; gallery: string[]; active: boolean }
type Appointment = { id: string | number; customer: string; phone: string; customerId: string | null; service: string; serviceId: string; serviceCategory: string; price: number; date: string; time: string; startsAt: string; dbStatus: string; status: 'Pendente' | 'Confirmado' | 'Concluído' | 'Cancelado' | 'Não compareceu' }
type Customer = { id: string; name: string; phone: string; email: string | null; notes: string; createdAt: string }
type OrderRecord = { id: string; customer: string; phone: string; customerId: string | null; total: number; fulfillment: string; status: string; paymentStatus: string; createdAt: string }
type PaymentRecord = { amount: number; status: string; createdAt: string; appointmentId: string | null; orderId: string | null; customerId: string | null; serviceId: string | null; paymentMethod: string | null; source: string; description: string | null }
type OrderItemRecord = { orderId: string; productId: string; productName: string; quantity: number; unitPrice: number; customerId: string | null; paymentStatus: string; createdAt: string }
type BusinessSettings = { name: string; address: string; phone: string; whatsapp: string; deliveryEnabled: boolean; pickupEnabled: boolean }
type BusinessHour = { weekday: number; opensAt: string; closesAt: string; active: boolean }
type PortfolioItem = { id: string; imagePath: string; imageUrl: string; description: string; originalUrl: string; sortOrder: number; active: boolean }
const weekdays = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado']

const seedServices: Service[] = [
  { id: 1, name: 'Corte masculino', description: 'Corte técnico, lavagem e acabamento personalizado.', price: 65, duration: 40, active: true },
  { id: 2, name: 'Degradê', description: 'Fade preciso, alinhamento e finalização.', price: 70, duration: 45, active: true },
  { id: 3, name: 'Corte + barba', description: 'Experiência completa de cuidado masculino.', price: 95, duration: 70, active: true },
  { id: 4, name: 'Barba', description: 'Design de barba, toalha quente e hidratação.', price: 45, duration: 30, active: true },
]

const seedProducts: Product[] = [
  { id: 1, name: 'Pomada Matte', category: 'Pomadas', description: 'Fixação forte com acabamento natural.', price: 58, stock: 12, image: 'matte', gallery: [], active: true },
  { id: 2, name: 'Óleo para Barba', category: 'Produtos para barba', description: 'Maciez, brilho e hidratação intensa.', price: 52, stock: 8, image: 'oil', gallery: [], active: true },
  { id: 3, name: 'Shampoo Detox', category: 'Shampoos', description: 'Limpeza profunda e sensação refrescante.', price: 64, stock: 15, image: 'shampoo', gallery: [], active: true },
  { id: 4, name: 'Kit Barba Completo', category: 'Acessórios', description: 'Kit essencial para cuidar da barba em casa.', price: 138, stock: 5, image: 'kit', gallery: [], active: true },
]

const minimumDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' }).format(new Date())
const dashboardNow = new Date()
const dashboardMonthDates = Array.from({ length: 6 }, (_, index) => {
  const date = new Date(dashboardNow)
  date.setMonth(date.getMonth() - (5 - index), 1)
  return date
})

const formatCurrency = (value: number) => value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const appointmentStatusLabels: Record<string, Appointment['status']> = {
  pending: 'Pendente',
  confirmed: 'Confirmado',
  completed: 'Concluído',
  cancelled: 'Cancelado',
  no_show: 'Não compareceu',
}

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
  const [catalogServices, setCatalogServices] = useState<Service[]>(isSupabaseConfigured ? [] : seedServices)
  const [catalogProducts, setCatalogProducts] = useState<Product[]>(isSupabaseConfigured ? [] : seedProducts)
  const [portfolio, setPortfolio] = useState<PortfolioItem[]>([])
  const [catalogError, setCatalogError] = useState('')
  const [cart, setCart] = useState<Product[]>(() => {
    try { return JSON.parse(localStorage.getItem('marechal-cart') ?? '[]') } catch { return [] }
  })
  const [selectedService, setSelectedService] = useState<Service | null>(isSupabaseConfigured ? null : seedServices[0])
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [bookingConfirmed, setBookingConfirmed] = useState(false)
  const [bookingSubmitting, setBookingSubmitting] = useState(false)
  const [bookingError, setBookingError] = useState('')
  const [checkoutConfirmed, setCheckoutConfirmed] = useState(false)
  const [checkoutName, setCheckoutName] = useState('')
  const [checkoutPhone, setCheckoutPhone] = useState('')
  const [checkoutError, setCheckoutError] = useState('')
  const [availableSlots, setAvailableSlots] = useState<{ startsAt: string; time: string }[]>([])
  const [slotsLoading, setSlotsLoading] = useState(false)
  const cartTotal = cart.reduce((sum, product) => sum + product.price, 0)

  useEffect(() => { localStorage.setItem('marechal-cart', JSON.stringify(cart)) }, [cart])

  useEffect(() => {
    if (!supabase) return
    const client = supabase
    let active = true
    async function loadCatalog() {
      const [serviceResult, productResult, portfolioResult] = await Promise.all([
        client.from('services').select('id,name,description,category,image_url,price,duration_minutes,active').eq('active', true).order('name'),
        client.from('products').select('id,name,description,image_url,gallery_urls,price,stock_quantity,active,categories(name)').eq('active', true).gt('stock_quantity', 0).order('name'),
        client.from('portfolio_items').select('id,image_path,description,original_url,sort_order,active').eq('active', true).order('sort_order'),
      ])
      const failure = serviceResult.error ?? productResult.error ?? portfolioResult.error
      if (failure) {
        if (active) setCatalogError(`Não foi possível carregar o catálogo: ${failure.message}`)
        return
      }
      if (!active) return
      const servicesFromDatabase = (serviceResult.data ?? []).map((row) => ({
        id: row.id,
        name: row.name,
        description: row.description ?? '',
        category: row.category ?? '',
        imageUrl: row.image_url ?? '',
        price: Number(row.price),
        duration: row.duration_minutes,
        active: row.active,
      }))
      setCatalogServices(servicesFromDatabase)
      setSelectedService(servicesFromDatabase[0] ?? null)
      setCatalogProducts((productResult.data ?? []).map((row) => {
        const category = Array.isArray(row.categories) ? row.categories[0] : row.categories
        return {
          id: row.id,
          name: row.name,
          category: category?.name ?? 'Sem categoria',
          description: row.description ?? '',
          price: Number(row.price),
          stock: row.stock_quantity,
          image: row.image_url ?? '',
          gallery: row.gallery_urls ?? [],
          active: row.active,
        }
      }))
      setPortfolio((portfolioResult.data ?? []).map((row) => ({
        id: row.id,
        imagePath: row.image_path,
        imageUrl: client.storage.from('marechal-media').getPublicUrl(row.image_path).data.publicUrl,
        description: row.description ?? '',
        originalUrl: row.original_url ?? '',
        sortOrder: row.sort_order,
        active: row.active,
      })))
    }
    void loadCatalog()
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!supabase || !bookingOpen || !date || !selectedService) {
      setAvailableSlots([])
      setTime('')
      return
    }
    const client = supabase
    const service = selectedService
    let active = true
    async function loadAvailability() {
      setSlotsLoading(true)
      setBookingError('')
      const { data: professional, error: professionalError } = await client
        .from('professionals')
        .select('id')
        .eq('active', true)
        .limit(1)
        .maybeSingle()
      if (professionalError || !professional) {
        if (active) {
          setBookingError(professionalError?.message ?? 'Nenhum profissional ativo está configurado.')
          setAvailableSlots([])
          setSlotsLoading(false)
        }
        return
      }
      const { data, error } = await client.rpc('available_appointment_slots', {
        p_professional_id: professional.id,
        p_service_id: service.id,
        p_day: date,
      })
      if (!active) return
      if (error) {
        setBookingError(`Não foi possível consultar os horários: ${error.message}`)
        setAvailableSlots([])
      } else {
        const slots = (data ?? []) as { starts_at: string }[]
        setAvailableSlots(slots.map((slot) => ({
          startsAt: slot.starts_at,
          time: new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(slot.starts_at)),
        })))
      }
      setSlotsLoading(false)
    }
    void loadAvailability()
    const channel = client.channel(`availability-${date}-${selectedService.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'appointments' }, () => { void loadAvailability() })
      .subscribe((status) => {
        if (status === 'CHANNEL_ERROR' && active) setBookingError('Não foi possível manter a disponibilidade atualizada em tempo real.')
      })
    return () => {
      active = false
      void client.removeChannel(channel)
    }
  }, [bookingOpen, date, selectedService])

  function openBooking(service?: Service) {
    const serviceToBook = service ?? catalogServices[0]
    if (!serviceToBook) {
      setCatalogError('Ainda não há serviços cadastrados para agendamento.')
      return
    }
    setSelectedService(serviceToBook)
    setBookingError('')
    setBookingConfirmed(false)
    setBookingOpen(true)
  }

  async function confirmBooking(event: FormEvent) {
    event.preventDefault()
    if (!supabase || !selectedService) {
      setBookingError('O agendamento requer conexão com o Supabase e um serviço cadastrado.')
      return
    }
    if (!name.trim() || !/\p{L}/u.test(name)) {
      setBookingError('Informe um nome válido que não seja apenas numérico.')
      return
    }
    if (phone.replace(/\D/g, '').length < 8) {
      setBookingError('Informe um telefone válido.')
      return
    }
    setBookingSubmitting(true)
    setBookingError('')
    const { data: professional, error: professionalError } = await supabase
      .from('professionals')
      .select('id')
      .eq('active', true)
      .limit(1)
      .maybeSingle()
    if (professionalError || !professional) {
      setBookingError(professionalError?.message ?? 'Nenhum profissional ativo está configurado.')
      setBookingSubmitting(false)
      return
    }
    const startsAt = availableSlots.find((slot) => slot.time === time)?.startsAt
    if (!startsAt) {
      setBookingError('Este horário deixou de estar disponível. Atualize a disponibilidade e escolha outro.')
      setBookingSubmitting(false)
      return
    }
    const { error } = await supabase.rpc('create_appointment', {
      p_professional_id: professional.id,
      p_service_id: selectedService.id,
      p_starts_at: startsAt,
      p_customer_name: name,
      p_customer_phone: phone,
    })
    if (error) {
      setBookingError(`Não foi possível concluir o agendamento: ${error.message}`)
      setBookingSubmitting(false)
      return
    }
    setBookingConfirmed(true)
    setBookingSubmitting(false)
  }

  async function finishOrder() {
    setCheckoutError('')
    if (!supabase || !cart.length) {
      setCheckoutError('A finalização do pedido requer conexão e produtos disponíveis.')
      return
    }
    const quantities = new Map<string, number>()
    cart.forEach((product) => quantities.set(String(product.id), (quantities.get(String(product.id)) ?? 0) + 1))
    const items = Array.from(quantities, ([product_id, quantity]) => ({ product_id, quantity }))
    const { error } = await supabase.rpc('create_order', {
      p_customer_name: checkoutName,
      p_customer_phone: checkoutPhone,
      p_fulfillment: 'pickup',
      p_items: items,
    })
    if (error) {
      setCheckoutError(`Não foi possível finalizar o pedido: ${error.message}`)
      return
    }
    setCheckoutConfirmed(true)
    setCart([])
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

        {catalogError && <p role="alert" className="bg-red-50 px-5 py-3 text-center text-sm text-red-800">{catalogError}</p>}

        <section id="servicos" className="bg-[#f1ede3] px-5 py-20 text-[#15161b] lg:px-8 lg:py-28">
          <div className="mx-auto max-w-7xl">
            <div className="mb-12"><p className="mb-3 text-xs font-bold uppercase tracking-[0.28em] text-[#9f7b37]">Especialidades do Marechal</p><h2 className="font-serif text-4xl md:text-6xl">Serviços</h2></div>
            <div className="grid gap-px bg-[#d5cfbf] md:grid-cols-2 lg:grid-cols-4">
              {catalogServices.map((service, index) => (
                <article key={service.id} className="group bg-[#f7f4ec] p-7 transition hover:bg-[#171922] hover:text-white">
                  <div className="mb-10 flex justify-between"><span className="text-xs font-bold tracking-[0.2em] text-[#9f7b37]">0{index + 1}</span><Clock3 size={18} className="text-[#9f7b37]" /></div>
                  <h3 className="font-serif text-2xl">{service.name}</h3><p className="mt-3 min-h-12 text-sm leading-6 text-[#777] group-hover:text-white/55">{service.description}</p>
                  <div className="mt-7 flex items-end justify-between border-t border-[#d5cfbf] pt-5 group-hover:border-white/10"><div><strong className="text-xl">{formatCurrency(service.price)}</strong><span className="ml-2 text-xs text-[#777] group-hover:text-white/50">{service.duration} min</span></div><button onClick={() => openBooking(service)} className="text-sm font-bold text-[#9f7b37] group-hover:text-[#d7b46a]">Agendar →</button></div>
                </article>
              ))}
              {catalogServices.length === 0 && <p className="bg-[#f7f4ec] p-7 text-sm text-[#777]">Nenhum serviço disponível no momento.</p>}
            </div>
          </div>
        </section>

        <section id="sobre" className="bg-[#10121a] px-5 py-20 lg:px-8 lg:py-28">
          <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-[.85fr_1fr]">
            <div className="relative mx-auto"><div className="absolute -inset-4 border border-[#d7b46a]/25" /><img className="relative h-[520px] w-full max-w-md object-cover grayscale" src="https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&w=900&q=85" alt="Barbeiro trabalhando" /></div>
            <div><p className="mb-3 text-xs font-bold uppercase tracking-[0.28em] text-[#d7b46a]">Uma tradição no cuidado masculino</p><h2 className="font-serif text-5xl md:text-6xl">O Marechal</h2><p className="mt-6 max-w-xl text-lg leading-8 text-white/60">Aqui, cada corte é executado com atenção aos detalhes e respeito ao seu estilo. Uma barbearia feita para homens que valorizam presença.</p><div className="mt-8 grid grid-cols-3 border-y border-white/10 py-6"><div><strong className="font-serif text-3xl text-[#d7b46a]">10+</strong><p className="mt-2 text-xs text-white/45">Anos de experiência</p></div><div className="border-x border-white/10 px-5"><strong className="font-serif text-3xl text-[#d7b46a]">1.2k</strong><p className="mt-2 text-xs text-white/45">Clientes atendidos</p></div><div className="pl-5"><strong className="font-serif text-3xl text-[#d7b46a]">5.0</strong><p className="mt-2 text-xs text-white/45">Avaliação</p></div></div><button onClick={() => openBooking()} className="mt-8 rounded-sm bg-[#d7b46a] px-7 py-4 font-bold text-[#10121a]">Reservar horário</button></div>
          </div>
        </section>

        <section className="bg-[#090b10] px-5 py-20 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <div className="mb-10 flex items-end justify-between"><div><p className="mb-3 text-xs font-bold uppercase tracking-[0.28em] text-[#d7b46a]">Trabalhos do Marechal</p><h2 className="font-serif text-4xl md:text-5xl">Nosso portfólio</h2></div><a href="https://www.instagram.com/bm_marechal/" target="_blank" rel="noreferrer" className="text-sm font-bold text-[#d7b46a]">Ver mais no Instagram ↗</a></div>
            {portfolio.length === 0 ? <p className="text-sm text-white/50">As fotos dos trabalhos serão publicadas aqui em breve.</p> : <div className="grid gap-3 grid-cols-2 md:grid-cols-3 lg:grid-cols-4">{portfolio.map((item) => <article key={item.id} className="group relative"><LightboxImage src={item.imageUrl} alt={item.description || 'Trabalho realizado no Marechal'} className="aspect-square w-full" />{item.description && <p className="mt-2 text-sm text-white/70">{item.description}</p>}{item.originalUrl && <a className="mt-1 inline-block text-xs text-[#d7b46a] underline" href={item.originalUrl} target="_blank" rel="noreferrer">Publicação original</a>}</article>)}</div>}
          </div>
        </section>

        <section id="loja" className="bg-[#f1ede3] px-5 py-20 text-[#15161b] lg:px-8">
          <div className="mx-auto max-w-7xl"><div className="mb-10 flex items-end justify-between"><div><p className="mb-3 text-xs font-bold uppercase tracking-[0.28em] text-[#9f7b37]">Produtos selecionados</p><h2 className="font-serif text-4xl md:text-5xl">Loja Marechal</h2></div><ShoppingBag className="text-[#9f7b37]" /></div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {catalogProducts.map((product) => <article key={product.id} className="bg-[#e8e2d5] p-5"><div className="mb-5 grid h-56 place-items-center bg-[linear-gradient(145deg,#d7cfbf,#f7f4ec)]">{product.image ? <img src={product.image} alt={product.name} className="h-full w-full object-cover" /> : <div className="grid size-28 place-items-center rounded-full border border-[#9f7b37]/30 font-serif text-2xl text-[#9f7b37]">M</div>}</div><p className="text-xs uppercase tracking-widest text-[#8c7960]">{product.category}</p><h3 className="mt-2 font-serif text-xl">{product.name}</h3><p className="mt-2 min-h-10 text-sm text-[#777]">{product.description}</p><div className="mt-4 flex items-center justify-between"><strong>{formatCurrency(product.price)}</strong><button onClick={() => setCart((current) => [...current, product])} className="grid size-10 place-items-center rounded-full border border-[#15161b]/20 hover:bg-[#15161b] hover:text-white" aria-label={`Adicionar ${product.name}`}><Plus size={16} /></button></div></article>)}
              {catalogProducts.length === 0 && <p className="bg-[#e8e2d5] p-7 text-sm text-[#777]">Nenhum produto disponível no momento.</p>}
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
        {bookingConfirmed ? <div className="py-8 text-center"><div className="mx-auto grid size-16 place-items-center rounded-full bg-[#d7b46a] text-2xl text-black"><Check /></div><h2 className="mt-6 font-serif text-4xl">Horário reservado</h2><p className="mt-4 text-[#686868]">{selectedService?.name} • {date} às {time}</p><p className="mt-3 text-sm text-[#686868]">Agendamento registrado no sistema.</p></div> :
        <form onSubmit={confirmBooking}><label className="block text-sm font-bold">Serviço<select required value={selectedService?.id ?? ''} onChange={(event) => setSelectedService(catalogServices.find((item) => String(item.id) === event.target.value) ?? null)} className="mt-2 w-full border border-[#d4cdbc] bg-white px-4 py-3">{catalogServices.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><div className="mt-5 grid gap-4 sm:grid-cols-2"><label className="text-sm font-bold">Data<input required type="date" min={minimumDate} value={date} onChange={(event) => setDate(event.target.value)} className="mt-2 w-full border border-[#d4cdbc] bg-white px-4 py-3" /></label><label className="text-sm font-bold">Telefone / WhatsApp<input required value={phone} onChange={(event) => setPhone(event.target.value)} className="mt-2 w-full border border-[#d4cdbc] bg-white px-4 py-3" /></label></div><label className="mt-5 block text-sm font-bold">Nome<input required value={name} onChange={(event) => setName(event.target.value)} className="mt-2 w-full border border-[#d4cdbc] bg-white px-4 py-3" /></label><fieldset className="mt-5"><legend className="mb-3 text-sm font-bold">Horários disponíveis (início a cada 30 min)</legend>{slotsLoading ? <p className="text-sm text-[#777]">Consultando disponibilidade...</p> : availableSlots.length === 0 ? <p className="text-sm text-[#777]">Nenhum horário disponível nesta data.</p> : <div className="grid grid-cols-3 gap-2">{availableSlots.map((slot) => <button type="button" key={slot.startsAt} onClick={() => setTime(slot.time)} className={`border py-3 text-sm ${time === slot.time ? 'border-[#15161b] bg-[#15161b] text-white' : 'border-[#d4cdbc] bg-white'}`}>{slot.time}</button>)}</div>}</fieldset>{bookingError && <p role="alert" className="mt-4 text-sm text-red-700">{bookingError}</p>}<button disabled={!selectedService || !date || !time || !name.trim() || !/\p{L}/u.test(name) || phone.replace(/\D/g, '').length < 8 || bookingSubmitting || slotsLoading} className="mt-6 w-full bg-[#d7b46a] py-4 font-bold text-black disabled:opacity-40">{bookingSubmitting ? 'Registrando...' : 'Confirmar agendamento'}</button></form>}
      </Modal>}

      {cartOpen && <Modal title="Seu carrinho" onClose={() => setCartOpen(false)}>
        {checkoutConfirmed ? <div className="py-8 text-center"><Check className="mx-auto text-green-600" size={48} /><h3 className="mt-4 font-serif text-3xl">Pedido registrado</h3><p className="mt-3 text-sm text-[#777]">Pagamento pendente até a retirada.</p></div> : cart.length === 0 ? <div className="py-10 text-center text-[#777]">Seu carrinho está vazio.</div> : <><div className="space-y-3">{cart.map((product, index) => <div key={`${product.id}-${index}`} className="flex items-center justify-between border-b border-[#ddd5c6] pb-3"><div><strong>{product.name}</strong><p className="text-sm text-[#777]">{formatCurrency(product.price)}</p></div><button onClick={() => setCart((current) => current.filter((_, itemIndex) => itemIndex !== index))} className="text-[#777]"><Trash2 size={17} /></button></div>)}</div><label className="mt-5 block text-sm font-bold">Seu nome<input required value={checkoutName} onChange={(event) => setCheckoutName(event.target.value)} className="mt-2 w-full border border-[#d4cdbc] bg-white px-4 py-3" /></label><label className="mt-4 block text-sm font-bold">Telefone<input required value={checkoutPhone} onChange={(event) => setCheckoutPhone(event.target.value)} className="mt-2 w-full border border-[#d4cdbc] bg-white px-4 py-3" /></label><div className="mt-6 flex justify-between border-t border-[#ddd5c6] pt-5"><strong>Total</strong><strong>{formatCurrency(cartTotal)}</strong></div>{checkoutError && <p role="alert" className="mt-4 text-sm text-red-700">{checkoutError}</p>}<button disabled={!checkoutName || !checkoutPhone} onClick={finishOrder} className="mt-6 w-full bg-[#15161b] py-4 font-bold text-white disabled:opacity-40">Finalizar pedido</button></>}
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
  const [authLoading, setAuthLoading] = useState(isSupabaseConfigured)
  const [authError, setAuthError] = useState('')
  const [section, setSection] = useState('Visão geral')
  const [services, setServices] = useState<Service[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [portfolioItems, setPortfolioItems] = useState<PortfolioItem[]>([])
  const [customers, setCustomers] = useState<Customer[]>([])
  const [orders, setOrders] = useState<OrderRecord[]>([])
  const [orderItems, setOrderItems] = useState<OrderItemRecord[]>([])
  const [payments, setPayments] = useState<PaymentRecord[]>([])
  const [settings, setSettings] = useState<BusinessSettings | null>(null)
  const [professionalId, setProfessionalId] = useState<string | null>(null)
  const [businessHours, setBusinessHours] = useState<BusinessHour[]>([])
  const [businessHoursConfigured, setBusinessHoursConfigured] = useState(false)
  const [dataLoading, setDataLoading] = useState(false)
  const [dataError, setDataError] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [mobileMenu, setMobileMenu] = useState(false)

  useEffect(() => {
    if (!supabase) return
    const client = supabase

    let active = true
    client.auth.getSession().then(async ({ data, error }) => {
      if (!active) return
      if (error) {
        setAuthError('Não foi possível verificar a sessão. Tente novamente.')
        setAuthLoading(false)
        return
      }
      if (!data.session) {
        setAuthLoading(false)
        return
      }

      const { data: profile, error: profileError } = await client
        .from('profiles')
        .select('role')
        .eq('id', data.session.user.id)
        .maybeSingle()

      if (!active) return
      if (profileError) {
        setAuthError(`Não foi possível validar sua permissão: ${profileError.message}`)
        await client.auth.signOut()
      } else if (profile?.role === 'admin') {
        setAuthenticated(true)
      } else {
        setAuthError('Esta conta não tem permissão de administrador.')
        await client.auth.signOut()
      }
      setAuthLoading(false)
    })

    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!authenticated || !supabase) return
    const client = supabase
    let active = true

    async function loadAdminData(background = false) {
      if (!background) setDataLoading(true)
      setDataError('')
      try {
        const [serviceResult, productResult, appointmentResult, customerResult, orderResult, paymentResult, settingsResult, portfolioResult, orderItemResult, professionalResult, businessHourResult] = await Promise.all([
          client.from('services').select('*').order('name'),
          client.from('products').select('id,name,description,image_url,gallery_urls,price,stock_quantity,active,categories(name)').order('name'),
          client.from('appointments').select('id,customer_id,customer_name,customer_phone,service_id,starts_at,status,service_name_snapshot,service_price_snapshot,service_category_snapshot,services(name,price,category)').order('starts_at'),
          client.from('customers').select('id,full_name,phone,email,notes,created_at').order('created_at', { ascending: false }),
          client.from('orders').select('id,customer_id,customer_name,customer_phone,total,fulfillment,status,payment_status,created_at').order('created_at', { ascending: false }),
          client.from('payments').select('amount,status,created_at,appointment_id,order_id,customer_id,service_id,payment_method,source,description').order('created_at', { ascending: false }),
          client.from('business_settings').select('name,address,phone,whatsapp,delivery_enabled,pickup_enabled').eq('id', true).maybeSingle(),
          client.from('portfolio_items').select('id,image_path,description,original_url,sort_order,active').order('sort_order'),
          client.from('order_items').select('order_id,product_id,product_name_snapshot,quantity,unit_price,orders!inner(customer_id,payment_status,created_at)'),
          client.from('professionals').select('id').eq('active', true).order('created_at').limit(1).maybeSingle(),
          client.from('business_hours').select('professional_id,weekday,opens_at,closes_at,active').order('weekday'),
        ])

        const firstError = [serviceResult, productResult, appointmentResult, customerResult, orderResult, paymentResult, settingsResult, portfolioResult, orderItemResult, professionalResult, businessHourResult].find((result) => result.error)?.error
        if (firstError) {
          if (active) setDataError(`Falha ao carregar dados do Supabase: ${firstError.message}`)
          return
        }
        if (!active) return

        setServices((serviceResult.data ?? []).map((row) => ({
          id: row.id,
          name: row.name,
          description: row.description ?? '',
          imageUrl: row.image_url ?? '',
          category: row.category ?? '',
          price: Number(row.price),
          duration: row.duration_minutes,
          active: row.active,
        })))
        setProducts((productResult.data ?? []).map((row) => {
          const category = Array.isArray(row.categories) ? row.categories[0] : row.categories
          return {
            id: row.id,
            name: row.name,
            category: category?.name ?? 'Sem categoria',
            description: row.description ?? '',
            price: Number(row.price),
            stock: row.stock_quantity,
            image: row.image_url ?? '',
            gallery: row.gallery_urls ?? [],
            active: row.active,
          }
        }))
        setAppointments((appointmentResult.data ?? []).map((row) => {
          const service = Array.isArray(row.services) ? row.services[0] : row.services
          const dateParts = new Intl.DateTimeFormat('en-GB', {
            timeZone: 'America/Sao_Paulo',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            hourCycle: 'h23',
          }).formatToParts(new Date(row.starts_at))
          const part = (type: Intl.DateTimeFormatPartTypes) => dateParts.find((item) => item.type === type)?.value ?? ''
          const rawStatus = String(row.status)
          return {
            id: row.id,
            customer: row.customer_name,
            phone: row.customer_phone,
            customerId: row.customer_id,
            service: row.service_name_snapshot ?? service?.name ?? 'Serviço removido',
            serviceId: row.service_id,
            serviceCategory: row.service_category_snapshot ?? service?.category ?? '',
            price: Number(row.service_price_snapshot ?? service?.price ?? 0),
            startsAt: row.starts_at,
            date: `${part('day')}/${part('month')}/${part('year')}`,
            time: `${part('hour')}:${part('minute')}`,
            dbStatus: rawStatus,
            status: appointmentStatusLabels[rawStatus] ?? 'Pendente',
          }
        }))
        setPortfolioItems((portfolioResult.data ?? []).map((row) => ({
          id: row.id,
          imagePath: row.image_path,
          imageUrl: client.storage.from('marechal-media').getPublicUrl(row.image_path).data.publicUrl,
          description: row.description ?? '',
          originalUrl: row.original_url ?? '',
          sortOrder: row.sort_order,
          active: row.active,
        })))
        setCustomers((customerResult.data ?? []).map((row) => ({
          id: row.id,
          name: row.full_name,
          phone: row.phone,
          email: row.email,
          notes: row.notes ?? '',
          createdAt: row.created_at,
        })))
        setOrders((orderResult.data ?? []).map((row) => ({
          id: row.id,
          customer: row.customer_name,
          phone: row.customer_phone,
          customerId: row.customer_id,
          total: Number(row.total),
          fulfillment: row.fulfillment,
          status: row.status,
          paymentStatus: row.payment_status,
          createdAt: row.created_at,
        })))
        setPayments((paymentResult.data ?? []).map((row) => ({
          amount: Number(row.amount),
          status: row.status,
          createdAt: row.created_at,
          appointmentId: row.appointment_id,
          orderId: row.order_id,
          customerId: row.customer_id,
          serviceId: row.service_id,
          paymentMethod: row.payment_method,
          source: row.source,
          description: row.description,
        })))
        setOrderItems((orderItemResult.data ?? []).map((row) => {
          const order = Array.isArray(row.orders) ? row.orders[0] : row.orders
          return {
            orderId: row.order_id,
            productId: row.product_id,
            productName: row.product_name_snapshot,
            quantity: row.quantity,
            unitPrice: Number(row.unit_price),
            customerId: order?.customer_id ?? null,
            paymentStatus: order?.payment_status ?? 'pending',
            createdAt: order?.created_at ?? '',
          }
        }))
        const activeProfessionalId = professionalResult.data?.id ?? null
        setProfessionalId(activeProfessionalId)
        const configuredHours = (businessHourResult.data ?? []).filter((row) => row.professional_id === activeProfessionalId)
        const hasActiveHours = configuredHours.some((row) => row.active)
        setBusinessHoursConfigured(hasActiveHours)
        setBusinessHours(weekdays.map((_, weekday) => {
          const configured = configuredHours.find((row) => row.weekday === weekday)
          return {
            weekday,
            opensAt: hasActiveHours ? configured?.opens_at?.slice(0, 5) ?? '09:00' : '09:00',
            closesAt: hasActiveHours ? configured?.closes_at?.slice(0, 5) ?? '18:00' : '20:00',
            active: hasActiveHours ? configured?.active ?? false : weekday >= 1 && weekday <= 5,
          }
        }))
        if (settingsResult.data) {
          setSettings({
            name: settingsResult.data.name,
            address: settingsResult.data.address ?? '',
            phone: settingsResult.data.phone ?? '',
            whatsapp: settingsResult.data.whatsapp ?? '',
            deliveryEnabled: settingsResult.data.delivery_enabled,
            pickupEnabled: settingsResult.data.pickup_enabled,
          })
        }
      } catch (error) {
        if (active) setDataError(`Falha ao carregar dados do Supabase: ${error instanceof Error ? error.message : 'erro desconhecido'}`)
      } finally {
        if (active && !background) setDataLoading(false)
      }
    }

    void loadAdminData()
    const tables = ['appointments', 'services', 'products', 'customers', 'orders', 'payments', 'business_settings', 'portfolio_items', 'business_hours'] as const
    let channel = client.channel('admin-dashboard-realtime')
    for (const table of tables) {
      channel = channel.on('postgres_changes', { event: '*', schema: 'public', table }, () => { void loadAdminData(true) })
    }
    channel.subscribe((status) => {
      if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        setDataError('Atualização em tempo real indisponível. Atualize os dados manualmente.')
      }
    })
    return () => {
      active = false
      void client.removeChannel(channel)
    }
  }, [authenticated])

  async function updateAppointmentStatus(id: string | number, status: Appointment['status']) {
    if (!supabase) return
    const statusValue = Object.entries(appointmentStatusLabels).find(([, label]) => label === status)?.[0]
    if (!statusValue) return
    const { data, error } = await supabase.rpc('update_appointment_status', {
      p_appointment_id: id,
      p_status: statusValue,
    })
    if (error) {
      setDataError(`Não foi possível atualizar o agendamento: ${error.message}`)
      return
    }
    if (!data) {
      setDataError('Não foi possível confirmar o agendamento: o registro não foi encontrado ou o usuário não tem permissão.')
      return
    }
    setAppointments((current) => current.map((item) => item.id === id ? { ...item, status, dbStatus: statusValue } : item))
    setDataError('')
  }

  async function toggleService(service: Service) {
    if (!supabase) return
    const active = !service.active
    const { error } = await supabase.from('services').update({ active }).eq('id', service.id)
    if (error) {
      setDataError(`Não foi possível atualizar o serviço: ${error.message}`)
      return
    }
    setServices((current) => current.map((item) => item.id === service.id ? { ...item, active } : item))
    setDataError('')
  }

  async function createService(form: FormData) {
    if (!supabase) return false
    let imageUrl: string | null = null
    const image = form.get('image')
    if (image instanceof File && image.size > 0) {
      try {
        imageUrl = (await uploadMedia(image, 'services')).publicUrl
      } catch (error) {
        setDataError(error instanceof Error ? error.message : 'Falha ao carregar imagem do serviço.')
        return false
      }
    }
    const values = {
      name: String(form.get('name') ?? '').trim(),
      category: String(form.get('category') ?? '').trim() || null,
      description: String(form.get('description') ?? '').trim(),
      price: Number(form.get('price')),
      duration_minutes: Number(form.get('duration')),
      image_url: imageUrl,
      active: true,
    }
    const { data, error } = await supabase.from('services').insert(values).select('*').single()
    if (error) {
      setDataError(`Não foi possível cadastrar o serviço: ${error.message}`)
      return false
    }
    setServices((current) => [...current, {
      id: data.id,
      name: data.name,
      category: data.category ?? '',
      description: data.description ?? '',
      price: Number(data.price),
      duration: data.duration_minutes,
      active: data.active,
      imageUrl: data.image_url ?? '',
    }])
    setDataError('')
    return true
  }

  async function createProduct(form: FormData) {
    if (!supabase) return false
    const categoryName = String(form.get('category') ?? '').trim()
    let categoryId: string | null = null
    if (categoryName) {
      const { data: category, error: categoryError } = await supabase
        .from('categories')
        .upsert({ name: categoryName, active: true }, { onConflict: 'name' })
        .select('id')
        .single()
      if (categoryError) {
        setDataError(`Não foi possível salvar a categoria: ${categoryError.message}`)
        return false
      }
      categoryId = category.id
    }

    const files = form.getAll('images').filter((file): file is File => file instanceof File && file.size > 0)
    let imageUrls: string[] = []
    try {
      imageUrls = (await Promise.all(files.map((file) => uploadMedia(file, 'products')))).map((file) => file.publicUrl)
    } catch (error) {
      setDataError(error instanceof Error ? error.message : 'Falha ao carregar imagens do produto.')
      return false
    }
    const values = {
      name: String(form.get('name') ?? '').trim(),
      description: String(form.get('description') ?? '').trim(),
      sku: String(form.get('sku') ?? '').trim() || null,
      category_id: categoryId,
      price: Number(form.get('price')),
      stock_quantity: Number(form.get('stock')),
      image_url: imageUrls[0] ?? null,
      gallery_urls: imageUrls,
      active: true,
    }
    const { data, error } = await supabase.from('products').insert(values).select('id,name,description,image_url,gallery_urls,price,stock_quantity,active,categories(name)').single()
    if (error) {
      setDataError(`Não foi possível cadastrar o produto: ${error.message}`)
      return false
    }
    const category = Array.isArray(data.categories) ? data.categories[0] : data.categories
    setProducts((current) => [...current, {
      id: data.id,
      name: data.name,
      category: category?.name ?? 'Sem categoria',
      description: data.description ?? '',
      price: Number(data.price),
      stock: data.stock_quantity,
      image: data.image_url ?? '',
      gallery: data.gallery_urls ?? [],
      active: data.active,
    }])
    setDataError('')
    return true
  }

  async function deactivateProduct(product: Product) {
    if (!supabase) return
    const { error } = await supabase.from('products').update({ active: false }).eq('id', product.id)
    if (error) {
      setDataError(`Não foi possível desativar o produto: ${error.message}`)
      return
    }
    setProducts((current) => current.filter((item) => item.id !== product.id))
    setDataError('')
  }

  async function updateService(service: Service, form: FormData) {
    if (!supabase) return false
    let imageUrl = service.imageUrl ?? null
    const image = form.get('image')
    let replacementUrl: string | null = null
    if (image instanceof File && image.size > 0) {
      try {
        replacementUrl = (await uploadMedia(image, 'services')).publicUrl
        imageUrl = replacementUrl
      } catch (error) {
        setDataError(error instanceof Error ? error.message : 'Falha ao carregar imagem do serviço.')
        return false
      }
    } else if (form.get('remove_image') === 'on') {
      imageUrl = null
    }
    const values = {
      name: String(form.get('name') ?? '').trim(),
      category: String(form.get('category') ?? '').trim() || null,
      description: String(form.get('description') ?? '').trim(),
      price: Number(form.get('price')),
      duration_minutes: Number(form.get('duration')),
      image_url: imageUrl,
    }
    const { error } = await supabase.from('services').update(values).eq('id', service.id)
    if (error) {
      if (replacementUrl) {
        const path = mediaPathFromPublicUrl(replacementUrl)
        if (path) await removeMedia(path)
      }
      setDataError(`Não foi possível atualizar o serviço: ${error.message}`)
      return false
    }
    setServices((current) => current.map((item) => item.id === service.id ? {
      ...item,
      ...values,
      category: values.category ?? '',
      duration: values.duration_minutes,
      imageUrl: values.image_url ?? '',
    } : item))
    const oldImage = service.imageUrl
    if (oldImage && oldImage !== imageUrl) {
      const oldPath = mediaPathFromPublicUrl(oldImage)
      if (oldPath) {
        try { await removeMedia(oldPath) } catch (error) {
          setDataError(error instanceof Error ? `Serviço salvo, mas a imagem anterior não foi removida: ${error.message}` : 'Serviço salvo, mas a imagem anterior não foi removida.')
          return true
        }
      }
    }
    setDataError('')
    return true
  }

  async function updateProduct(product: Product, form: FormData) {
    if (!supabase) return false
    const categoryName = String(form.get('category') ?? '').trim()
    let categoryId: string | null = null
    if (categoryName) {
      const { data: category, error } = await supabase.from('categories')
        .upsert({ name: categoryName, active: true }, { onConflict: 'name' })
        .select('id')
        .single()
      if (error) {
        setDataError(`Não foi possível atualizar a categoria: ${error.message}`)
        return false
      }
      categoryId = category.id
    }
    const files = form.getAll('images').filter((file): file is File => file instanceof File && file.size > 0)
    let uploadedUrls: string[] = []
    try {
      uploadedUrls = (await Promise.all(files.map((file) => uploadMedia(file, 'products')))).map((file) => file.publicUrl)
    } catch (error) {
      setDataError(error instanceof Error ? error.message : 'Falha ao carregar imagens do produto.')
      return false
    }
    let gallery = Array.isArray(product.gallery) ? [...product.gallery] : []
    const removeUrls = new Set(form.getAll('remove_gallery').map(String))
    gallery = gallery.filter((url) => !removeUrls.has(url))
    gallery.push(...uploadedUrls)
    let imageUrl = uploadedUrls[0] ?? product.image
    if (form.get('remove_image') === 'on') imageUrl = gallery[0] ?? ''
    if (!imageUrl && gallery.length) imageUrl = gallery[0]
    const values = {
      name: String(form.get('name') ?? '').trim(),
      description: String(form.get('description') ?? '').trim(),
      sku: String(form.get('sku') ?? '').trim() || null,
      category_id: categoryId,
      price: Number(form.get('price')),
      stock_quantity: Number(form.get('stock')),
      low_stock_threshold: Number(form.get('low_stock_threshold')),
      image_url: imageUrl || null,
      gallery_urls: gallery,
    }
    const { error } = await supabase.from('products').update(values).eq('id', product.id)
    if (error) {
      setDataError(`Não foi possível atualizar o produto: ${error.message}`)
      return false
    }
    const category = categoryName || 'Sem categoria'
    setProducts((current) => current.map((item) => item.id === product.id ? {
      ...item, ...values, category, price: values.price, stock: values.stock_quantity,
      image: values.image_url ?? '', gallery,
    } : item))
    const oldUrls = [product.image, ...(product.gallery ?? [])].filter((url): url is string => Boolean(url))
    for (const oldUrl of oldUrls) {
      if (oldUrl === imageUrl || gallery.includes(oldUrl)) continue
      const path = mediaPathFromPublicUrl(oldUrl)
      if (path) {
        try { await removeMedia(path) } catch (error) {
          setDataError(error instanceof Error ? `Produto salvo, mas uma imagem removida permaneceu no Storage: ${error.message}` : 'Produto salvo, mas uma imagem removida permaneceu no Storage.')
          return true
        }
      }
    }
    setDataError('')
    return true
  }

  async function createPortfolioItem(form: FormData) {
    if (!supabase) return false
    const file = form.get('image')
    if (!(file instanceof File) || file.size === 0) {
      setDataError('Selecione uma imagem para o portfólio.')
      return false
    }
    let uploaded: Awaited<ReturnType<typeof uploadMedia>>
    try {
      uploaded = await uploadMedia(file, 'portfolio')
    } catch (error) {
      setDataError(error instanceof Error ? error.message : 'Falha ao carregar imagem do portfólio.')
      return false
    }
    const { data, error } = await supabase.from('portfolio_items').insert({
      image_path: uploaded.path,
      description: String(form.get('description') ?? '').trim(),
      original_url: String(form.get('original_url') ?? '').trim() || null,
      sort_order: portfolioItems.length,
      active: true,
    }).select('id,image_path,description,original_url,sort_order,active').single()
    if (error) {
      await removeMedia(uploaded.path)
      setDataError(`Não foi possível registrar a foto no portfólio: ${error.message}`)
      return false
    }
    setPortfolioItems((current) => [...current, {
      id: data.id,
      imagePath: data.image_path,
      imageUrl: uploaded.publicUrl,
      description: data.description ?? '',
      originalUrl: data.original_url ?? '',
      sortOrder: data.sort_order,
      active: data.active,
    }])
    setDataError('')
    return true
  }

  async function updatePortfolioItem(item: PortfolioItem, form: FormData) {
    if (!supabase) return false
    const values = {
      description: String(form.get('description') ?? '').trim(),
      original_url: String(form.get('original_url') ?? '').trim() || null,
      active: form.get('active') === 'on',
    }
    const { error } = await supabase.from('portfolio_items').update(values).eq('id', item.id)
    if (error) {
      setDataError(`Não foi possível atualizar a foto: ${error.message}`)
      return false
    }
    setPortfolioItems((current) => current.map((entry) => entry.id === item.id ? {
      ...entry,
      description: values.description,
      originalUrl: values.original_url ?? '',
      active: values.active,
    } : entry))
    setDataError('')
    return true
  }

  async function deletePortfolioItem(item: PortfolioItem) {
    if (!supabase) return
    const { error } = await supabase.from('portfolio_items').delete().eq('id', item.id)
    if (error) {
      setDataError(`Não foi possível remover a foto: ${error.message}`)
      return
    }
    setPortfolioItems((current) => current.filter((entry) => entry.id !== item.id))
    try {
      await removeMedia(item.imagePath)
      setDataError('')
    } catch (error) {
      setDataError(error instanceof Error ? `Foto removida do portfólio, mas não do Storage: ${error.message}` : 'Foto removida do portfólio, mas não do Storage.')
    }
  }

  async function movePortfolioItem(item: PortfolioItem, direction: -1 | 1) {
    if (!supabase) return
    const sorted = [...portfolioItems].sort((a, b) => a.sortOrder - b.sortOrder)
    const currentIndex = sorted.findIndex((entry) => entry.id === item.id)
    const nextIndex = currentIndex + direction
    if (nextIndex < 0 || nextIndex >= sorted.length) return
    const other = sorted[nextIndex]
    const { error: firstError } = await supabase.from('portfolio_items').update({ sort_order: other.sortOrder }).eq('id', item.id)
    if (firstError) {
      setDataError(`Não foi possível reordenar a foto: ${firstError.message}`)
      return
    }
    const { error: secondError } = await supabase.from('portfolio_items').update({ sort_order: item.sortOrder }).eq('id', other.id)
    if (secondError) {
      setDataError(`A ordem ficou parcialmente atualizada: ${secondError.message}`)
      return
    }
    setPortfolioItems((current) => current.map((entry) => entry.id === item.id
      ? { ...entry, sortOrder: other.sortOrder }
      : entry.id === other.id ? { ...entry, sortOrder: item.sortOrder } : entry))
    setDataError('')
  }

  async function changeStock(product: Product, delta: number) {
    if (!supabase) return
    const { error } = await supabase.rpc('adjust_product_stock', {
      p_product_id: product.id,
      p_delta: delta,
      p_reason: 'Ajuste manual pelo painel administrativo',
    })
    if (error) {
      setDataError(`Não foi possível ajustar o estoque. Verifique a migration de estoque: ${error.message}`)
      return
    }
    setProducts((current) => current.map((item) => item.id === product.id ? { ...item, stock: item.stock + delta } : item))
    setDataError('')
  }

  async function updateOrderStatus(order: OrderRecord, status: string, paymentMethod = 'pix') {
    if (!supabase) return
    if (status === 'paid' && order.paymentStatus !== 'paid') {
      const { error } = await supabase.rpc('settle_order', {
        p_order_id: order.id,
        p_payment_method: paymentMethod,
      })
      if (error) {
        setDataError(`Não foi possível registrar o pagamento do pedido: ${error.message}`)
        return
      }
      setOrders((current) => current.map((item) => item.id === order.id
        ? { ...item, status, paymentStatus: 'paid' }
        : item))
      setDataError('')
      return
    }

    const { error } = await supabase.from('orders').update({ status }).eq('id', order.id)
    if (error) {
      setDataError(`Não foi possível atualizar o pedido: ${error.message}`)
      return
    }
    setOrders((current) => current.map((item) => item.id === order.id ? { ...item, status } : item))
    setDataError('')
  }

  async function createManualService(form: FormData) {
    if (!supabase) return false
    const startsAtValue = String(form.get('starts_at') ?? '')
    const startsAt = new Date(`${startsAtValue}:00-03:00`)
    if (!startsAtValue || Number.isNaN(startsAt.getTime())) {
      setDataError('Informe uma data e hora válidas para o atendimento.')
      return false
    }
    const amount = Number(form.get('amount'))
    if (!Number.isFinite(amount) || amount < 0) {
      setDataError('Informe um valor recebido válido.')
      return false
    }
    const { error } = await supabase.rpc('record_manual_service', {
      p_customer_name: String(form.get('customer_name') ?? '').trim(),
      p_customer_phone: String(form.get('customer_phone') ?? '').trim(),
      p_customer_email: String(form.get('customer_email') ?? '').trim() || null,
      p_service_id: String(form.get('service_id') ?? ''),
      p_starts_at: startsAt.toISOString(),
      p_amount: amount,
      p_payment_method: String(form.get('payment_method') ?? ''),
    })
    if (error) {
      setDataError(`Não foi possível registrar o atendimento: ${error.message}`)
      return false
    }
    setDataError('')
    return true
  }

  async function createManualSale(form: FormData) {
    if (!supabase) return false
    let items: { product_id: string; quantity: number }[]
    try {
      const parsed: unknown = JSON.parse(String(form.get('items') ?? '[]'))
      if (!Array.isArray(parsed) || !parsed.every((item: unknown) =>
        typeof item === 'object' && item !== null &&
        'product_id' in item && typeof item.product_id === 'string' &&
        'quantity' in item && typeof item.quantity === 'number' &&
        Number.isInteger(item.quantity) && item.quantity > 0
      )) throw new Error('Selecione produtos e quantidades válidas.')
      items = parsed.map((item) => ({
        product_id: item.product_id,
        quantity: item.quantity,
      }))
      if (!items.length) throw new Error('Selecione ao menos um produto.')
    } catch (error) {
      setDataError(error instanceof Error ? error.message : 'Selecione produtos e quantidades válidas.')
      return false
    }
    const { error } = await supabase.rpc('record_manual_sale', {
      p_customer_name: String(form.get('customer_name') ?? '').trim(),
      p_customer_phone: String(form.get('customer_phone') ?? '').trim(),
      p_customer_email: String(form.get('customer_email') ?? '').trim() || null,
      p_items: items,
      p_payment_method: String(form.get('payment_method') ?? ''),
    })
    if (error) {
      setDataError(`Não foi possível registrar a venda: ${error.message}`)
      return false
    }
    setDataError('')
    return true
  }

  async function updateCustomer(customer: Customer, form: FormData) {
    if (!supabase) return false
    const values = {
      full_name: String(form.get('name') ?? '').trim().replace(/\s+/g, ' '),
      phone: String(form.get('phone') ?? '').trim(),
      email: String(form.get('email') ?? '').trim() || null,
      notes: String(form.get('notes') ?? '').trim() || null,
      updated_at: new Date().toISOString(),
    }
    if (values.full_name.split(' ').length < 2 || values.phone.replace(/\D/g, '').length < 8) {
      setDataError('Informe nome e sobrenome e um telefone válido.')
      return false
    }
    const { error } = await supabase.from('customers').update(values).eq('id', customer.id)
    if (error) {
      setDataError(`Não foi possível atualizar o cliente (verifique se o telefone já existe): ${error.message}`)
      return false
    }
    setCustomers((current) => current.map((item) => item.id === customer.id ? {
      ...item, name: values.full_name, phone: values.phone, email: values.email, notes: values.notes ?? '',
    } : item))
    setDataError('')
    return true
  }

  async function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase) return
    const form = new FormData(event.currentTarget)
    const updated = {
      name: String(form.get('name') ?? ''),
      address: String(form.get('address') ?? ''),
      phone: String(form.get('phone') ?? ''),
      whatsapp: String(form.get('whatsapp') ?? ''),
      pickup_enabled: form.get('pickup_enabled') === 'on',
      delivery_enabled: form.get('delivery_enabled') === 'on',
    }
    const { error } = await supabase.from('business_settings').upsert({ id: true, ...updated })
    if (error) {
      setDataError(`Não foi possível salvar as configurações: ${error.message}`)
      return
    }
    setSettings({
      name: updated.name,
      address: updated.address,
      phone: updated.phone,
      whatsapp: updated.whatsapp,
      pickupEnabled: updated.pickup_enabled,
      deliveryEnabled: updated.delivery_enabled,
    })
    setDataError('')
  }

  async function saveBusinessHours(hours: BusinessHour[]) {
    if (!supabase) return false
    if (!professionalId) {
      setDataError('Nenhum profissional ativo está configurado. Execute as migrations do Supabase e tente novamente.')
      return false
    }
    const updatedHours = hours.map((hour) => ({
      professional_id: professionalId,
      weekday: hour.weekday,
      opens_at: hour.opensAt,
      closes_at: hour.closesAt,
      active: hour.active,
    }))
    const invalidHours = updatedHours.some((hour) => hour.active && hour.opens_at >= hour.closes_at)
    if (invalidHours) {
      setDataError('Em cada dia ativo, o horário de abertura deve ser anterior ao fechamento.')
      return false
    }
    const { error } = await supabase.from('business_hours').upsert(updatedHours, { onConflict: 'professional_id,weekday' })
    if (error) {
      setDataError(`Não foi possível salvar os horários: ${error.message}`)
      return false
    }
    setBusinessHours(updatedHours.map((hour) => ({
      weekday: hour.weekday,
      opensAt: hour.opens_at,
      closesAt: hour.closes_at,
      active: hour.active,
    })))
    setBusinessHoursConfigured(true)
    setDataError('')
    return true
  }

  async function login(event: FormEvent) {
    event.preventDefault()
    setAuthError('')
    if (!supabase) {
      setAuthError('Supabase não configurado. Defina URL e publishable key no .env.')
      return
    }

    const client = supabase
    setAuthLoading(true)
    const { data, error } = await client.auth.signInWithPassword({ email, password })
    if (error || !data.session) {
      setAuthError(error?.message ?? 'Não foi possível iniciar a sessão.')
      setAuthLoading(false)
      return
    }

    const { data: profile, error: profileError } = await client
      .from('profiles')
      .select('role')
      .eq('id', data.session.user.id)
      .maybeSingle()

    if (profileError) {
      setAuthError(`Não foi possível validar sua permissão: ${profileError.message}`)
      await client.auth.signOut()
    } else if (profile?.role === 'admin') {
      setAuthenticated(true)
    } else {
      setAuthError('Esta conta não tem permissão de administrador.')
      await client.auth.signOut()
    }
    setAuthLoading(false)
  }

  async function logout() {
    if (supabase) await supabase.auth.signOut()
    setAuthenticated(false)
  }

  if (authLoading) return <div className="grid min-h-screen place-items-center bg-[#090b10] text-white">Verificando acesso...</div>
  if (!authenticated) return (
    <div className="grid min-h-screen place-items-center bg-[#090b10] p-5 text-white"><form onSubmit={login} className="w-full max-w-md rounded-sm border border-[#d7b46a]/20 bg-[#11141d] p-8"><div className="mb-8 flex justify-center"><Logo /></div><h1 className="text-center font-serif text-3xl">Painel administrativo</h1><p className="mt-2 text-center text-sm text-white/45">Entre com a conta autorizada de administrador.</p><label className="mt-8 block text-sm">E-mail<input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-2 w-full border border-white/10 bg-[#090b10] px-4 py-3" /></label><label className="mt-4 block text-sm">Senha<input required type="password" value={password} onChange={(event) => setPassword(event.target.value)} className="mt-2 w-full border border-white/10 bg-[#090b10] px-4 py-3" /></label>{authError && <p role="alert" className="mt-4 text-sm text-red-300">{authError}</p>}<button disabled={!isSupabaseConfigured} className="mt-6 w-full bg-[#d7b46a] py-4 font-bold text-black disabled:cursor-not-allowed disabled:opacity-50">Entrar no painel</button>{!isSupabaseConfigured && <p className="mt-3 text-center text-xs text-red-300">Configure URL e publishable key no .env.</p>}</form></div>
  )

  const nav = [
    ['Visão geral', LayoutDashboard], ['Agenda', CalendarDays], ['Clientes', Users], ['Serviços', Scissors],
    ['Produtos', Package], ['Estoque', ShoppingBag], ['Portfólio', Images], ['Pedidos', ShoppingCart], ['Financeiro', DollarSign],
    ['Lançamento manual', Plus], ['Horários', Clock3], ['Relatórios', BarChart3], ['Configurações', Settings],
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
          {dataError && <p role="alert" className="mb-5 border border-red-200 bg-red-50 p-4 text-sm text-red-800">{dataError}</p>}
          {dataLoading ? <p className="rounded-sm border border-[#dedacb] bg-white p-8 text-center text-[#777]">Carregando dados do Supabase...</p> : <>
            {section === 'Visão geral' && <Dashboard appointments={appointments} customers={customers} orders={orders} payments={payments} />}
            {section === 'Agenda' && <Agenda appointments={appointments} onStatusChange={updateAppointmentStatus} />}
            {section === 'Clientes' && <Clients customers={customers} appointments={appointments} orders={orders} orderItems={orderItems} payments={payments} onUpdate={updateCustomer} />}
            {section === 'Serviços' && <AdminServices services={services} onToggle={toggleService} onCreate={createService} onUpdate={updateService} />}
            {section === 'Produtos' && <AdminProducts products={products} onDeactivate={deactivateProduct} onCreate={createProduct} onUpdate={updateProduct} />}
            {section === 'Estoque' && <Stock products={products} onChange={changeStock} />}
            {section === 'Portfólio' && <PortfolioManager items={portfolioItems} onCreate={createPortfolioItem} onUpdate={updatePortfolioItem} onDelete={deletePortfolioItem} onMove={movePortfolioItem} />}
            {section === 'Pedidos' && <Orders orders={orders} onStatusChange={updateOrderStatus} />}
            {section === 'Financeiro' && <Financial payments={payments} />}
            {section === 'Lançamento manual' && <ManualRecords services={services} products={products} onCreateService={createManualService} onCreateSale={createManualSale} />}
            {section === 'Horários' && <BusinessHours hours={businessHours} configured={businessHoursConfigured} professionalConfigured={Boolean(professionalId)} onSave={saveBusinessHours} />}
            {section === 'Relatórios' && <Reports appointments={appointments} products={products} />}
            {section === 'Configurações' && <SettingsPage settings={settings} onSave={saveSettings} />}
          </>}
        </main>
      </div>
    </div>
  )
}

function EmptyState({ children }: { children: string }) {
  return <p className="rounded-sm border border-dashed border-[#d6d1c5] bg-white p-8 text-center text-sm text-[#777]">{children}</p>
}

function PortfolioManager({ items, onCreate, onUpdate, onDelete, onMove }: {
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

function LightboxImage({ src, alt, className = '' }: { src: string; alt: string; className?: string }) {
  const [open, setOpen] = useState(false)
  return <>
    <button type="button" onClick={() => setOpen(true)} className={`block overflow-hidden ${className}`} aria-label={`Ampliar imagem: ${alt}`}>
      <img src={src} alt={alt} className="h-full w-full object-cover" />
    </button>
    {open && <div className="fixed inset-0 z-[70] grid place-items-center bg-black/90 p-5" role="dialog" aria-modal="true" onClick={() => setOpen(false)}><button type="button" onClick={() => setOpen(false)} className="absolute right-5 top-5 text-white" aria-label="Fechar"><X size={28} /></button><img src={src} alt={alt} className="max-h-[90vh] max-w-full object-contain" /></div>}
  </>
}

function Dashboard({ appointments, customers, orders, payments }: { appointments: Appointment[]; customers: Customer[]; orders: OrderRecord[]; payments: PaymentRecord[] }) {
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

function Agenda({ appointments, onStatusChange }: { appointments: Appointment[]; onStatusChange: (id: string | number, status: Appointment['status']) => void }) {
  return <div className="overflow-hidden rounded-sm border border-[#dedacb] bg-white"><div className="flex items-center justify-between border-b border-[#dedacb] p-5"><h3 className="font-serif text-xl">Agendamentos</h3><span className="text-sm text-[#777]">{appointments.length} registro(s)</span></div>{appointments.length === 0 ? <EmptyState>Nenhum agendamento cadastrado no Supabase.</EmptyState> : <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="bg-[#f8f7f2] text-xs uppercase text-[#777]"><tr><th className="p-4">Cliente</th><th className="p-4">Serviço</th><th className="p-4">Data</th><th className="p-4">Status</th></tr></thead><tbody>{appointments.map((item) => <tr key={item.id} className="border-t border-[#eee]"><td className="p-4"><strong>{item.customer}</strong><p className="text-xs text-[#777]">{item.phone}</p></td><td className="p-4">{item.service}</td><td className="p-4">{item.date} · {item.time}</td><td className="p-4"><select value={item.status} onChange={(event) => onStatusChange(item.id, event.target.value as Appointment['status'])} className="border border-[#ddd] px-3 py-2"><option>Pendente</option><option>Confirmado</option><option>Concluído</option><option>Cancelado</option><option>Não compareceu</option></select></td></tr>)}</tbody></table></div>}</div>
}

function Clients({ customers, appointments, orders, orderItems, payments, onUpdate }: {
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

function AdminServices({ services, onToggle, onCreate, onUpdate }: { services: Service[]; onToggle: (service: Service) => void; onCreate: (form: FormData) => Promise<boolean>; onUpdate: (service: Service, form: FormData) => Promise<boolean> }) {
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<string | number | null>(null)
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (await onCreate(new FormData(event.currentTarget))) setAdding(false)
  }
  async function submitUpdate(event: FormEvent<HTMLFormElement>, service: Service) {
    event.preventDefault()
    if (await onUpdate(service, new FormData(event.currentTarget))) setEditing(null)
  }
  return <div>
    <div className="mb-5 flex items-center justify-between"><h3 className="font-serif text-xl">Serviços ({services.length})</h3><button onClick={() => setAdding(!adding)} className="flex items-center gap-2 bg-[#171922] px-4 py-3 text-sm font-bold text-white"><Plus size={16} /> Novo serviço</button></div>
    {adding && <form onSubmit={submit} className="mb-5 grid gap-3 rounded-sm border border-[#dedacb] bg-white p-5 md:grid-cols-2"><label className="text-sm">Nome<input name="name" required className="mt-1 w-full border px-3 py-2" /></label><label className="text-sm">Categoria<input name="category" className="mt-1 w-full border px-3 py-2" /></label><label className="text-sm md:col-span-2">Descrição<input name="description" className="mt-1 w-full border px-3 py-2" /></label><label className="text-sm">Preço (R$)<input name="price" type="number" min="0" step="0.01" required className="mt-1 w-full border px-3 py-2" /></label><label className="text-sm">Duração (min)<input name="duration" type="number" min="1" required className="mt-1 w-full border px-3 py-2" /></label><label className="text-sm md:col-span-2">Imagem (JPG, PNG ou WEBP; até 5 MB)<input name="image" type="file" accept="image/jpeg,image/png,image/webp" className="mt-1 block w-full border px-3 py-2" /></label><button className="bg-[#d7b46a] px-4 py-3 font-bold md:col-span-2">Salvar serviço no Supabase</button></form>}
    {services.length === 0 ? <EmptyState>Nenhum serviço cadastrado no Supabase. Cadastre um serviço para começar.</EmptyState> : <div className="grid gap-4 md:grid-cols-2">{services.map((service) => <div key={service.id} className="rounded-sm border border-[#dedacb] bg-white p-5">{service.imageUrl && <LightboxImage src={service.imageUrl} alt={service.name} className="mb-4 h-40 w-full" />}<div className="flex items-start justify-between"><div><h3 className="font-serif text-xl">{service.name}</h3><p className="mt-2 text-sm text-[#777]">{service.description}</p></div><button onClick={() => onToggle(service)} className={`rounded-full px-3 py-1 text-xs ${service.active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{service.active ? 'Ativo' : 'Inativo'}</button></div><div className="mt-5 flex items-center justify-between border-t border-[#eee] pt-4"><div><strong>{formatCurrency(service.price)}</strong><span className="ml-3 text-sm text-[#777]">{service.duration} min</span></div><button onClick={() => setEditing(editing === service.id ? null : service.id)} className="text-sm font-bold text-[#9f7b37]">Editar</button></div>{editing === service.id && <form onSubmit={(event) => submitUpdate(event, service)} className="mt-4 grid gap-3 border-t pt-4"><input name="name" required defaultValue={service.name} className="border px-3 py-2" /><input name="category" defaultValue="" placeholder="Categoria" className="border px-3 py-2" /><textarea name="description" defaultValue={service.description} className="border px-3 py-2" /><div className="grid grid-cols-2 gap-3"><input name="price" type="number" min="0" step="0.01" required defaultValue={service.price} className="border px-3 py-2" /><input name="duration" type="number" min="1" required defaultValue={service.duration} className="border px-3 py-2" /></div><input name="image" type="file" accept="image/jpeg,image/png,image/webp" className="border px-3 py-2 text-sm" />{service.imageUrl && <label className="flex items-center gap-2 text-sm"><input name="remove_image" type="checkbox" /> Remover imagem atual</label>}<button className="bg-[#171922] px-4 py-3 font-bold text-white">Salvar alterações</button></form>}</div>)}</div>}
  </div>
}

function AdminProducts({ products, onDeactivate, onCreate, onUpdate }: { products: Product[]; onDeactivate: (product: Product) => void; onCreate: (form: FormData) => Promise<boolean>; onUpdate: (product: Product, form: FormData) => Promise<boolean> }) {
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<string | number | null>(null)
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (await onCreate(new FormData(event.currentTarget))) setAdding(false)
  }
  async function submitUpdate(event: FormEvent<HTMLFormElement>, product: Product) {
    event.preventDefault()
    if (await onUpdate(product, new FormData(event.currentTarget))) setEditing(null)
  }
  return <div>
    <div className="mb-5 flex items-center justify-between"><h3 className="font-serif text-xl">Produtos ({products.length})</h3><button onClick={() => setAdding(!adding)} className="flex items-center gap-2 bg-[#171922] px-4 py-3 text-sm font-bold text-white"><Plus size={16} /> Novo produto</button></div>
    {adding && <form onSubmit={submit} className="mb-5 grid gap-3 rounded-sm border border-[#dedacb] bg-white p-5 md:grid-cols-2"><label className="text-sm">Nome<input name="name" required className="mt-1 w-full border px-3 py-2" /></label><label className="text-sm">Categoria<input name="category" placeholder="Opcional" className="mt-1 w-full border px-3 py-2" /></label><label className="text-sm md:col-span-2">Descrição<input name="description" className="mt-1 w-full border px-3 py-2" /></label><label className="text-sm">SKU<input name="sku" className="mt-1 w-full border px-3 py-2" /></label><label className="text-sm">Preço (R$)<input name="price" type="number" min="0" step="0.01" required className="mt-1 w-full border px-3 py-2" /></label><label className="text-sm">Estoque inicial<input name="stock" type="number" min="0" required className="mt-1 w-full border px-3 py-2" /></label><label className="text-sm md:col-span-2">Imagens (várias; JPG, PNG ou WEBP; até 5 MB por imagem)<input name="images" type="file" multiple accept="image/jpeg,image/png,image/webp" className="mt-1 block w-full border px-3 py-2" /></label><button className="bg-[#d7b46a] px-4 py-3 font-bold md:col-span-2">Salvar produto no Supabase</button></form>}
    {products.length === 0 ? <EmptyState>Nenhum produto cadastrado no Supabase. Cadastre um produto para começar.</EmptyState> : <div className="space-y-3">{products.map((product) => <div key={product.id} className="rounded-sm border border-[#dedacb] bg-white p-4">{(product.gallery.length ? product.gallery : product.image ? [product.image] : []).length > 0 && <div className="mb-4 flex gap-2 overflow-x-auto">{(product.gallery.length ? product.gallery : [product.image]).filter(Boolean).map((url) => <LightboxImage key={url} src={url} alt={product.name} className="h-24 w-24 shrink-0" />)}</div>}<div className="flex items-center justify-between"><div><strong>{product.name}</strong><p className="text-xs text-[#777]">{product.category} · {product.active ? 'Ativo' : 'Inativo'}</p></div><div className="flex items-center gap-4"><span>{formatCurrency(product.price)}</span><span className={product.stock < 6 ? 'text-red-600' : 'text-[#777]'}>{product.stock} un.</span>{product.active && <button onClick={() => onDeactivate(product)} className="text-[#777]" aria-label={`Desativar ${product.name}`}><Trash2 size={16} /></button>}<button onClick={() => setEditing(editing === product.id ? null : product.id)} className="text-sm font-bold text-[#9f7b37]">Editar</button></div></div>{editing === product.id && <form onSubmit={(event) => submitUpdate(event, product)} className="mt-4 grid gap-3 border-t pt-4 md:grid-cols-2"><input name="name" required defaultValue={product.name} className="border px-3 py-2" /><input name="category" defaultValue={product.category === 'Sem categoria' ? '' : product.category} className="border px-3 py-2" /><textarea name="description" defaultValue={product.description} className="border px-3 py-2 md:col-span-2" /><input name="sku" placeholder="SKU (manter atual se vazio)" className="border px-3 py-2" /><input name="price" type="number" min="0" step="0.01" required defaultValue={product.price} className="border px-3 py-2" /><input name="stock" type="number" min="0" required defaultValue={product.stock} className="border px-3 py-2" /><input name="low_stock_threshold" type="number" min="0" defaultValue={5} className="border px-3 py-2" /><label className="text-sm md:col-span-2">Adicionar imagens à galeria<input name="images" type="file" multiple accept="image/jpeg,image/png,image/webp" className="mt-1 block w-full border px-3 py-2" /></label><div className="md:col-span-2">{product.gallery.map((url) => <label key={url} className="mr-3 inline-flex items-center gap-1 text-xs"><input type="checkbox" name="remove_gallery" value={url} /> Remover imagem</label>)}</div>{product.image && <label className="flex items-center gap-2 text-sm"><input name="remove_image" type="checkbox" /> Trocar imagem principal pela primeira da galeria</label>}<button className="bg-[#171922] px-4 py-3 font-bold text-white md:col-span-2">Salvar alterações</button></form>}</div>)}</div>}
  </div>
}

function Stock({ products, onChange }: { products: Product[]; onChange: (product: Product, delta: number) => void }) {
  const activeProducts = products.filter((product) => product.active)
  if (activeProducts.length === 0) return <EmptyState>Nenhum produto ativo para movimentação de estoque.</EmptyState>
  return <div className="rounded-sm border border-[#dedacb] bg-white p-5"><h3 className="font-serif text-xl">Movimentação de estoque</h3><div className="mt-5 space-y-3">{activeProducts.map((product) => <div key={product.id} className="flex items-center justify-between border-b border-[#eee] py-3"><strong>{product.name}</strong><div className="flex items-center gap-2"><button disabled={product.stock <= 0} onClick={() => onChange(product, -1)} className="grid size-8 place-items-center border disabled:opacity-40"><Minus size={14} /></button><strong className="w-10 text-center">{product.stock}</strong><button onClick={() => onChange(product, 1)} className="grid size-8 place-items-center border"><Plus size={14} /></button></div></div>)}</div></div>
}

function ManualRecords({ services, products, onCreateService, onCreateSale }: {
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

function Orders({ orders, onStatusChange }: { orders: OrderRecord[]; onStatusChange: (order: OrderRecord, status: string, paymentMethod?: string) => void }) {
  const [paymentMethod, setPaymentMethod] = useState('pix')
  if (orders.length === 0) return <EmptyState>Nenhum pedido registrado no Supabase.</EmptyState>
  return <div className="overflow-hidden rounded-sm border border-[#dedacb] bg-white"><div className="border-b border-[#dedacb] p-5 font-serif text-xl">Pedidos ({orders.length})</div>{orders.map((order) => <div key={order.id} className="grid gap-3 border-t border-[#eee] p-4 text-sm sm:grid-cols-[1fr_1fr_1fr_1.5fr_2fr]"><strong title={order.id}>#{order.id.slice(0, 8)}</strong><span>{order.customer} · {order.phone}</span><span>{formatCurrency(order.total)}</span>{order.paymentStatus !== 'paid' && order.status !== 'cancelled' && <select aria-label="Forma de pagamento" value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)} className="border border-[#ddd] px-3 py-2"><option value="pix">Pix</option><option value="cash">Dinheiro</option><option value="debit_card">Cartão de débito</option><option value="credit_card">Cartão de crédito</option><option value="other">Outro</option></select>}{order.status === 'cancelled' ? <span className="self-center text-[#777]">Cancelado</span> : <select value={order.status} onChange={(event) => onStatusChange(order, event.target.value, paymentMethod)} className="border border-[#ddd] px-3 py-2"><option value="awaiting_payment">Aguardando pagamento</option><option value="paid">Pago</option><option value="preparing">Em preparação</option><option value="ready_for_pickup">Disponível para retirada</option><option value="shipped">Enviado</option><option value="completed">Concluído</option>{order.paymentStatus !== 'paid' && <option value="cancelled">Cancelado</option>}</select>}</div>)}</div>
}

function Financial({ payments }: { payments: PaymentRecord[] }) {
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

function Reports({ appointments, products }: { appointments: Appointment[]; products: Product[] }) {
  const counts = appointments.reduce<Record<string, number>>((result, item) => {
    result[item.service] = (result[item.service] ?? 0) + 1
    return result
  }, {})
  const topServices = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 5)
  const lowStock = products.filter((item) => item.active && item.stock <= 5)
  return <div className="grid gap-5 md:grid-cols-2"><div className="rounded-sm border border-[#dedacb] bg-white p-5"><h3 className="font-serif text-xl">Serviços mais agendados</h3>{topServices.length === 0 ? <p className="mt-5 text-sm text-[#777]">Sem agendamentos para gerar relatório.</p> : topServices.map(([name, value]) => <div key={name} className="mt-5"><div className="flex justify-between text-sm"><span>{name}</span><strong>{value}</strong></div></div>)}</div><div className="rounded-sm border border-[#dedacb] bg-white p-5"><h3 className="font-serif text-xl">Estoque baixo</h3>{lowStock.length === 0 ? <p className="mt-5 text-sm text-[#777]">Nenhum produto ativo com estoque baixo.</p> : lowStock.map((product) => <div key={product.id} className="mt-4 flex justify-between text-sm"><span>{product.name}</span><strong>{product.stock} un.</strong></div>)}</div></div>
}

function BusinessHours({ hours, configured, professionalConfigured, onSave }: {
  hours: BusinessHour[]
  configured: boolean
  professionalConfigured: boolean
  onSave: (hours: BusinessHour[]) => Promise<boolean>
}) {
  const [draftHours, setDraftHours] = useState(hours)
  const [confirming, setConfirming] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const changes = draftHours.filter((hour) => {
    const current = hours.find((item) => item.weekday === hour.weekday)
    return !current || current.active !== hour.active || current.opensAt !== hour.opensAt || current.closesAt !== hour.closesAt
  })

  function updateHour(weekday: number, patch: Partial<BusinessHour>) {
    setDraftHours((current) => current.map((hour) => hour.weekday === weekday ? { ...hour, ...patch } : hour))
    setSaved(false)
  }

  async function confirmSchedule() {
    setSaving(true)
    const didSave = await onSave(draftHours)
    setSaving(false)
    setConfirming(false)
    setSaved(didSave)
  }

  return <>
    <form onSubmit={(event) => { event.preventDefault(); setConfirming(true) }} className="max-w-3xl rounded-sm border border-[#dedacb] bg-white p-6">
      <h2 className="font-serif text-xl">Horários de funcionamento</h2>
      <p className="mt-1 text-sm text-[#777]">Edite a grade e revise as alterações antes de publicá-las na agenda dos clientes.</p>
      {!professionalConfigured && <p role="alert" className="mt-4 border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">Nenhum profissional ativo foi encontrado. Execute as migrations do Supabase para configurar o profissional inicial.</p>}
      {!configured && professionalConfigured && <p className="mt-4 border border-blue-200 bg-blue-50 p-3 text-sm text-blue-800">Sugestão não publicada: segunda a sexta, das 09:00 às 20:00; sábado e domingo fechados. Revise e confirme para disponibilizar os horários aos clientes.</p>}
      {saved && <p role="status" className="mt-4 border border-green-200 bg-green-50 p-3 text-sm text-green-800">Horários atualizados. A agenda dos clientes já usa esta grade.</p>}
      <div className="mt-5 space-y-3">{draftHours.map((hour) => <div key={hour.weekday} className="grid items-center gap-3 border-b border-[#eee] pb-3 sm:grid-cols-[1fr_1fr_1fr_1fr]">
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={hour.active} disabled={!professionalConfigured} onChange={(event) => updateHour(hour.weekday, { active: event.target.checked })} />{weekdays[hour.weekday]}</label>
        <label className="text-xs text-[#777]">Abre<input type="time" value={hour.opensAt} disabled={!professionalConfigured} onChange={(event) => updateHour(hour.weekday, { opensAt: event.target.value })} className="mt-1 w-full border px-2 py-2 text-sm text-[#171922] disabled:opacity-50" /></label>
        <label className="text-xs text-[#777]">Fecha<input type="time" value={hour.closesAt} disabled={!professionalConfigured} onChange={(event) => updateHour(hour.weekday, { closesAt: event.target.value })} className="mt-1 w-full border px-2 py-2 text-sm text-[#171922] disabled:opacity-50" /></label>
      </div>)}</div>
      <button type="submit" disabled={!professionalConfigured || (configured && changes.length === 0)} className="mt-5 bg-[#171922] px-6 py-3 font-bold text-white disabled:cursor-not-allowed disabled:opacity-50">Revisar alteração</button>
    </form>
    {confirming && <Modal title="Confirmar alteração de horário" onClose={() => setConfirming(false)}>
      <p className="text-sm text-[#555]">Ao confirmar, esta grade passa a definir os horários que os clientes podem agendar.</p>
      <div className="mt-4 max-h-64 space-y-2 overflow-y-auto">{(configured ? changes : draftHours).map((hour) => <div key={hour.weekday} className="flex justify-between border-b border-[#ddd5c6] py-2 text-sm"><strong>{weekdays[hour.weekday]}</strong><span>{hour.active ? `${hour.opensAt}–${hour.closesAt}` : 'Fechado'}</span></div>)}</div>
      <div className="mt-6 flex justify-end gap-3"><button type="button" onClick={() => setConfirming(false)} className="border border-[#bbb] px-4 py-3 text-sm">Voltar e revisar</button><button type="button" disabled={saving} onClick={() => void confirmSchedule()} className="bg-[#d7b46a] px-4 py-3 text-sm font-bold text-black disabled:opacity-50">{saving ? 'Salvando...' : 'Confirmar e publicar'}</button></div>
    </Modal>}
  </>
}

function SettingsPage({ settings, onSave }: { settings: BusinessSettings | null; onSave: (event: FormEvent<HTMLFormElement>) => void }) {
  return <form onSubmit={onSave} className="max-w-3xl rounded-sm border border-[#dedacb] bg-white p-6"><h3 className="font-serif text-xl">Dados da barbearia</h3>{!settings && <p className="mt-3 text-sm text-amber-700">Configurações ainda não cadastradas. Ao salvar, uma configuração será criada.</p>}<div className="mt-5 grid gap-4 sm:grid-cols-2"><label className="text-sm font-bold">Nome<input name="name" defaultValue={settings?.name ?? ''} required className="mt-2 w-full border border-[#ddd] px-4 py-3" /></label><label className="text-sm font-bold">Telefone<input name="phone" defaultValue={settings?.phone ?? ''} className="mt-2 w-full border border-[#ddd] px-4 py-3" /></label><label className="text-sm font-bold">WhatsApp<input name="whatsapp" defaultValue={settings?.whatsapp ?? ''} className="mt-2 w-full border border-[#ddd] px-4 py-3" /></label><label className="text-sm font-bold sm:col-span-2">Endereço<input name="address" defaultValue={settings?.address ?? ''} className="mt-2 w-full border border-[#ddd] px-4 py-3" /></label></div><div className="mt-6 flex gap-6 text-sm"><label className="flex items-center gap-2"><input name="pickup_enabled" type="checkbox" defaultChecked={settings?.pickupEnabled ?? false} /> Retirada</label><label className="flex items-center gap-2"><input name="delivery_enabled" type="checkbox" defaultChecked={settings?.deliveryEnabled ?? false} /> Entrega</label></div><button className="mt-6 bg-[#171922] px-6 py-3 font-bold text-white">Salvar configurações</button></form>
}

function AppRoutes() {
  const location = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [location.pathname])
  return <Routes><Route path="/" element={<PublicApp />} /><Route path="/admin" element={<AdminApp />} /><Route path="*" element={<Navigate to="/" replace />} /></Routes>
}

export default function App() {
  return <BrowserRouter><AppRoutes /></BrowserRouter>
}
