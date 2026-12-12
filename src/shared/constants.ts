import type { Appointment, Product, Service } from './types'

export const weekdays = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado']

export const seedServices: Service[] = [
  { id: 1, name: 'Corte masculino', description: 'Corte técnico, lavagem e acabamento personalizado.', price: 65, duration: 40, active: true },
  { id: 2, name: 'Degradê', description: 'Fade preciso, alinhamento e finalização.', price: 70, duration: 45, active: true },
  { id: 3, name: 'Corte + barba', description: 'Experiência completa de cuidado masculino.', price: 95, duration: 70, active: true },
  { id: 4, name: 'Barba', description: 'Design de barba, toalha quente e hidratação.', price: 45, duration: 30, active: true },
]

export const seedProducts: Product[] = [
  { id: 1, name: 'Pomada Matte', category: 'Pomadas', description: 'Fixação forte com acabamento natural.', price: 58, stock: 12, image: 'matte', gallery: [], active: true },
  { id: 2, name: 'Óleo para Barba', category: 'Produtos para barba', description: 'Maciez, brilho e hidratação intensa.', price: 52, stock: 8, image: 'oil', gallery: [], active: true },
  { id: 3, name: 'Shampoo Detox', category: 'Shampoos', description: 'Limpeza profunda e sensação refrescante.', price: 64, stock: 15, image: 'shampoo', gallery: [], active: true },
  { id: 4, name: 'Kit Barba Completo', category: 'Acessórios', description: 'Kit essencial para cuidar da barba em casa.', price: 138, stock: 5, image: 'kit', gallery: [], active: true },
]

export const minimumDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' }).format(new Date())
export const dashboardNow = new Date()
export const dashboardMonthDates = Array.from({ length: 6 }, (_, index) => {
  const date = new Date(dashboardNow)
  date.setMonth(date.getMonth() - (5 - index), 1)
  return date
})


export const appointmentStatusLabels: Record<string, Appointment['status']> = {
  pending: 'Pendente',
  confirmed: 'Confirmado',
  completed: 'Concluído',
  cancelled: 'Cancelado',
  no_show: 'Não compareceu',
}

