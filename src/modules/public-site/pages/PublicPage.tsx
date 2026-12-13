import { useEffect, useState, type FormEvent } from 'react'
import { CalendarDays, Clock3, Menu, Phone, ShoppingBag, ShoppingCart, X, Plus, Trash2, Check, MapPin, Camera, ArrowUpRight } from 'lucide-react'
import { isSupabaseConfigured, supabase } from '../../../lib/supabase'
import { canSubmitBooking, isValidCustomerName } from '../../appointments/bookingValidation'
import { minimumDate, seedProducts, seedServices } from '../../../shared/constants'
import { formatCurrency } from '../../../shared/format'
import { LightboxImage, Logo, Modal } from '../../../shared/components'
import type { PortfolioItem, Product, Service } from '../../../shared/types'

const currentYear = new Date().getFullYear()

export function PublicPage() {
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
    setAvailableSlots([])
    setTime('')
    setBookingError('')
    setBookingConfirmed(false)
    setBookingOpen(true)
  }

  function closeBooking() {
    setBookingOpen(false)
    setAvailableSlots([])
    setTime('')
  }

  async function confirmBooking(event: FormEvent) {
    event.preventDefault()
    if (!supabase || !selectedService) {
      setBookingError('O agendamento requer conexão com o Supabase e um serviço cadastrado.')
      return
    }
    if (!isValidCustomerName(name)) {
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
        {menuOpen && <nav className="grid gap-4 border-t border-white/10 bg-[#10121a] px-5 py-5 lg:hidden"><a href="#servicos" onClick={() => setMenuOpen(false)}>Serviços</a><a href="#loja" onClick={() => setMenuOpen(false)}>Loja</a><a href="#sobre" onClick={() => setMenuOpen(false)}>O Marechal</a><a href="#portfolio" onClick={() => setMenuOpen(false)}>Portfólio</a><a href="#contato" onClick={() => setMenuOpen(false)}>Contato</a><button onClick={() => openBooking()} className="bg-[#d7b46a] py-3 font-bold text-black">Agendar horário</button></nav>}
      </header>

      <main id="top">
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
            <div><p className="mb-3 text-xs font-bold uppercase tracking-[0.28em] text-[#d7b46a]">Uma tradição no cuidado masculino</p><h2 className="font-serif text-5xl md:text-6xl">O Marechal</h2><p className="mt-6 max-w-xl text-lg leading-8 text-white/60">Aqui, cada corte é executado com atenção aos detalhes e respeito ao seu estilo. Uma barbearia feita para homens que valorizam presença.</p><button onClick={() => openBooking()} className="mt-8 rounded-sm bg-[#d7b46a] px-7 py-4 font-bold text-[#10121a]">Reservar horário</button></div>
          </div>
        </section>

        <section id="portfolio" className="bg-[#090b10] px-5 py-20 lg:px-8">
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

        <footer id="contato" className="border-t border-[#d7b46a]/20 bg-[#07080c] px-5 pb-6 pt-14 lg:px-8">
          <div className="mx-auto grid max-w-7xl gap-10 md:grid-cols-[1.4fr_.7fr_1fr]">
            <div><Logo /><p className="mt-5 max-w-sm text-sm leading-6 text-white/55">Tradição, técnica e estilo em cada atendimento. Agende seu horário e venha conhecer o Marechal.</p></div>
            <div><h2 className="text-xs font-bold uppercase tracking-[.22em] text-[#d7b46a]">Navegação</h2><div className="mt-5 grid gap-3 text-sm text-white/60"><a className="hover:text-[#d7b46a]" href="#servicos">Serviços</a><a className="hover:text-[#d7b46a]" href="#loja">Loja</a><a className="hover:text-[#d7b46a]" href="#sobre">O Marechal</a><a className="hover:text-[#d7b46a]" href="#portfolio">Portfólio</a></div></div>
            <div><h2 className="text-xs font-bold uppercase tracking-[.22em] text-[#d7b46a]">Visite e fale conosco</h2><a href="https://www.google.com/maps/search/?api=1&query=Av.+Marechal+Deodoro+159%2C+Assis%2C+SP" target="_blank" rel="noreferrer" className="mt-5 flex items-start gap-3 text-sm leading-6 text-white/60 hover:text-[#d7b46a]"><MapPin size={17} className="mt-1 shrink-0" />Av. Marechal Deodoro, 159<br />Assis — SP</a><div className="mt-4 flex gap-3"><a href="https://wa.me/5518996613721?utm_source=chatgpt.com" target="_blank" rel="noreferrer" aria-label="WhatsApp" className="grid size-10 place-items-center rounded-full border border-white/15 text-white/70 transition hover:border-[#d7b46a] hover:text-[#d7b46a]"><Phone size={17}/></a><a href="https://www.instagram.com/bm_marechal/" target="_blank" rel="noreferrer" aria-label="Instagram Marechal" className="grid size-10 place-items-center rounded-full border border-white/15 text-white/70 transition hover:border-[#d7b46a] hover:text-[#d7b46a]"><Camera size={17}/></a><a href="#top" aria-label="Voltar ao início" className="grid size-10 place-items-center rounded-full border border-white/15 text-white/70 transition hover:border-[#d7b46a] hover:text-[#d7b46a]"><ArrowUpRight size={17}/></a></div></div>
          </div><div className="mx-auto mt-10 max-w-7xl border-t border-white/10 pt-5 text-xs text-white/35">© {currentYear} Barbearia Marechal. Todos os direitos reservados.</div>
        </footer>
      </main>

      {bookingOpen && <Modal title={bookingConfirmed ? '' : 'Escolha seu horário'} onClose={closeBooking}>
        {bookingConfirmed ? <div className="py-8 text-center"><div className="mx-auto grid size-16 place-items-center rounded-full bg-[#d7b46a] text-2xl text-black"><Check /></div><h2 className="mt-6 font-serif text-4xl">Horário reservado</h2><p className="mt-4 text-[#686868]">{selectedService?.name} • {date} às {time}</p><p className="mt-3 text-sm text-[#686868]">Agendamento registrado no sistema.</p></div> :
        <form onSubmit={confirmBooking}><label className="block text-sm font-bold">Serviço<select required value={selectedService?.id ?? ''} onChange={(event) => { setSelectedService(catalogServices.find((item) => String(item.id) === event.target.value) ?? null); setAvailableSlots([]); setTime('') }} className="mt-2 w-full border border-[#d4cdbc] bg-white px-4 py-3">{catalogServices.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><div className="mt-5 grid gap-4 sm:grid-cols-2"><label className="text-sm font-bold">Data<input required type="date" min={minimumDate} value={date} onChange={(event) => { setDate(event.target.value); setAvailableSlots([]); setTime('') }} className="mt-2 w-full border border-[#d4cdbc] bg-white px-4 py-3" /></label><label className="text-sm font-bold">Telefone / WhatsApp<input required value={phone} onChange={(event) => setPhone(event.target.value)} className="mt-2 w-full border border-[#d4cdbc] bg-white px-4 py-3" /></label></div><label className="mt-5 block text-sm font-bold">Nome<input required value={name} onChange={(event) => setName(event.target.value)} className="mt-2 w-full border border-[#d4cdbc] bg-white px-4 py-3" /></label><fieldset className="mt-5"><legend className="mb-3 text-sm font-bold">Horários disponíveis (início a cada 30 min)</legend>{slotsLoading ? <p className="text-sm text-[#777]">Consultando disponibilidade...</p> : availableSlots.length === 0 ? <p className="text-sm text-[#777]">Nenhum horário disponível nesta data.</p> : <div className="grid grid-cols-3 gap-2">{availableSlots.map((slot) => <button type="button" key={slot.startsAt} onClick={() => setTime(slot.time)} className={`border py-3 text-sm ${time === slot.time ? 'border-[#15161b] bg-[#15161b] text-white' : 'border-[#d4cdbc] bg-white'}`}>{slot.time}</button>)}</div>}</fieldset>{bookingError && <p role="alert" className="mt-4 text-sm text-red-700">{bookingError}</p>}<button disabled={!canSubmitBooking({ hasService: Boolean(selectedService), date, time, name, phone, isSubmitting: bookingSubmitting, isLoadingSlots: slotsLoading })} className="mt-6 w-full bg-[#d7b46a] py-4 font-bold text-black disabled:opacity-40">{bookingSubmitting ? 'Registrando...' : 'Confirmar agendamento'}</button></form>}
      </Modal>}

      {cartOpen && <Modal title="Seu carrinho" onClose={() => setCartOpen(false)}>
        {checkoutConfirmed ? <div className="py-8 text-center"><Check className="mx-auto text-green-600" size={48} /><h3 className="mt-4 font-serif text-3xl">Pedido registrado</h3><p className="mt-3 text-sm text-[#777]">Pagamento pendente até a retirada.</p></div> : cart.length === 0 ? <div className="py-10 text-center text-[#777]">Seu carrinho está vazio.</div> : <><div className="space-y-3">{cart.map((product, index) => <div key={`${product.id}-${index}`} className="flex items-center justify-between border-b border-[#ddd5c6] pb-3"><div><strong>{product.name}</strong><p className="text-sm text-[#777]">{formatCurrency(product.price)}</p></div><button onClick={() => setCart((current) => current.filter((_, itemIndex) => itemIndex !== index))} className="text-[#777]"><Trash2 size={17} /></button></div>)}</div><label className="mt-5 block text-sm font-bold">Seu nome<input required value={checkoutName} onChange={(event) => setCheckoutName(event.target.value)} className="mt-2 w-full border border-[#d4cdbc] bg-white px-4 py-3" /></label><label className="mt-4 block text-sm font-bold">Telefone<input required value={checkoutPhone} onChange={(event) => setCheckoutPhone(event.target.value)} className="mt-2 w-full border border-[#d4cdbc] bg-white px-4 py-3" /></label><div className="mt-6 flex justify-between border-t border-[#ddd5c6] pt-5"><strong>Total</strong><strong>{formatCurrency(cartTotal)}</strong></div>{checkoutError && <p role="alert" className="mt-4 text-sm text-red-700">{checkoutError}</p>}<button disabled={!checkoutName || !checkoutPhone} onClick={finishOrder} className="mt-6 w-full bg-[#15161b] py-4 font-bold text-white disabled:opacity-40">Finalizar pedido</button></>}
      </Modal>}
      <a href="https://wa.me/5518996613721?utm_source=chatgpt.com" target="_blank" rel="noreferrer" className="fixed bottom-5 right-5 z-30 grid size-14 place-items-center rounded-full bg-[#25D366] text-white shadow-xl" aria-label="WhatsApp"><Phone size={22} fill="currentColor" /></a>
    </div>
  )
}
