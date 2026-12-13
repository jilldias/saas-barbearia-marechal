import { BarChart3, CalendarDays, Clock3, DollarSign, LayoutDashboard, Menu, Package, Settings, ShoppingBag, ShoppingCart, UserRound, Users, X, Scissors, LogOut, Plus, Images } from 'lucide-react'
import { isSupabaseConfigured } from '../../../lib/supabase'
import { Logo } from '../../../shared/components'
import { Agenda } from '../../appointments/components/Agenda'
import { BusinessHours } from '../../appointments/components/BusinessHours'
import { Clients } from '../../customers/components/Clients'
import { Dashboard } from '../../dashboard/components/Dashboard'
import { Financial } from '../../finance/components/Financial'
import { Stock } from '../../inventory/components/Stock'
import { Orders } from '../../orders/components/Orders'
import { PortfolioManager } from '../../portfolio/components/PortfolioManager'
import { AdminProducts } from '../../products/components/ProductManagement'
import { Reports } from '../../reports/components/Reports'
import { ManualRecords } from '../../sales/components/ManualRecords'
import { AdminServices } from '../../services/components/ServiceManagement'
import { SettingsPage } from '../../settings/components/SettingsPage'
import { useAdminController } from '../hooks/useAdminController'

export function AdminPage() {
  const {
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
  } = useAdminController()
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
      <aside className={`fixed inset-y-0 left-0 z-50 w-72 border-r border-white/5 bg-[#10121a] text-white shadow-2xl transition lg:translate-x-0 ${mobileMenu ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex h-24 items-center justify-between px-5"><Logo compact /><button onClick={() => setMobileMenu(false)} className="lg:hidden"><X /></button></div>
        <p className="px-7 pb-3 pt-2 text-[10px] font-bold uppercase tracking-[.22em] text-white/35">Gestão</p><nav className="grid gap-1 px-3">{nav.map(([name, Icon]) => <button key={name} onClick={() => { setSection(name); setMobileMenu(false) }} className={`flex items-center gap-3 rounded-lg px-4 py-3 text-left text-sm ${section === name ? 'bg-[#d7b46a] font-bold text-black shadow-md shadow-black/10' : 'text-white/60 hover:bg-white/5 hover:text-white'}`}><Icon size={18} />{name}</button>)}</nav>
        <button onClick={logout} className="absolute bottom-5 left-3 flex w-[264px] items-center gap-3 px-4 py-3 text-sm text-white/50"><LogOut size={18} /> Sair</button>
      </aside>
      <div className="lg:ml-72">
        <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-[#e8e4dc] bg-white/95 px-5 backdrop-blur lg:px-8"><div className="flex items-center gap-3"><button onClick={() => setMobileMenu(true)} className="grid size-10 place-items-center rounded-lg border border-[#e8e4dc] lg:hidden" aria-label="Abrir navegação"><Menu /></button><div><p className="text-xs text-[#777]">Barbearia Marechal · Administração</p><h1 className="font-serif text-2xl">{section}</h1></div></div><div className="grid size-10 place-items-center rounded-full bg-[#f4eedf] text-[#9f7b37]"><UserRound size={18} /></div></header>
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
