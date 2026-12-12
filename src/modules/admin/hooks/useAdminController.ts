import { useEffect, useState, type FormEvent } from 'react'
import { isSupabaseConfigured, supabase } from '../../../lib/supabase'
import { mediaPathFromPublicUrl, removeMedia, uploadMedia } from '../../../lib/storage'
import { appointmentStatusLabels, weekdays } from '../../../shared/constants'
import type { Appointment, BusinessHour, BusinessSettings, Customer, OrderItemRecord, OrderRecord, PaymentRecord, PortfolioItem, Product, Service } from '../../../shared/types'

export function useAdminController() {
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
  return {
    authenticated,
    authLoading,
    authError,
    section,
    setSection,
    services,
    products,
    appointments,
    portfolioItems,
    customers,
    orders,
    orderItems,
    payments,
    settings,
    professionalId,
    businessHours,
    businessHoursConfigured,
    dataLoading,
    dataError,
    email,
    setEmail,
    password,
    setPassword,
    mobileMenu,
    setMobileMenu,
    updateAppointmentStatus,
    toggleService,
    createService,
    updateService,
    deactivateProduct,
    createProduct,
    updateProduct,
    createPortfolioItem,
    updatePortfolioItem,
    deletePortfolioItem,
    movePortfolioItem,
    changeStock,
    updateOrderStatus,
    createManualService,
    createManualSale,
    updateCustomer,
    saveSettings,
    saveBusinessHours,
    login,
    logout,
  }
}
