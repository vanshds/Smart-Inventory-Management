import { useState, useEffect, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, AreaChart, Area
} from 'recharts';
import { 
  Package, IndianRupee, AlertTriangle, FileText, ArrowRight, Loader2, LogOut, PackageSearch,
  ShoppingCart, BarChart3, TrendingUp, Zap, Boxes, Truck, Calculator
} from 'lucide-react';


import { toast } from 'react-hot-toast';
import { io } from 'socket.io-client';
import useAuthStore from '../store/authStore';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { triggerAutoReorder, triggerROPCalibration, fetchActivePurchaseOrders, receivePurchaseOrder } from '../services/poService';
import { getDashboardAnalytics, getProductAnalytics, getEnrichedProducts } from '../services/dashboardService';

export default function Dashboard() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, logout } = useAuthStore();
  const [selectedProductSku, setSelectedProductSku] = useState('');

  // Strict Spec Compliance - Task 4 & 5
  const { data: analytics, isLoading: loadingAnalytics } = useQuery({ 
    queryKey: ['dashboardAnalytics'], 
    queryFn: getDashboardAnalytics,
    refetchInterval: 30000 // Auto refresh every 30s
  });
  
  const { data: products } = useQuery({ 
    queryKey: ['enrichedProducts'], 
    queryFn: getEnrichedProducts 
  });
  
  const { data: productTrend, isLoading: loadingTrend } = useQuery({ 
    queryKey: ['productAnalytics', selectedProductSku], 
    queryFn: () => getProductAnalytics(selectedProductSku),
    enabled: !!selectedProductSku
  });

  const { data: activePos } = useQuery({ 
    queryKey: ['activePos'], 
    queryFn: fetchActivePurchaseOrders 
  });

  const receiveMutation = useMutation({
    mutationFn: receivePurchaseOrder,
    onSuccess: () => {
      toast.success('Inventory Updated!', { icon: '📦' });
      queryClient.invalidateQueries({ queryKey: ['activePos'] });
      queryClient.invalidateQueries({ queryKey: ['dashboardAnalytics'] });
      queryClient.invalidateQueries({ queryKey: ['enrichedProducts'] });
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Receiving failed')
  });

  // Task 6: Mapping ROP + Stock logic for Visualization
  const graphData = useMemo(() => {
    if (!productTrend || !products || !selectedProductSku) return [];
    const product = products.find(p => p.sku === selectedProductSku);
    const rop = product?.rop || 0;
    
    let currentStock = product?.stock || 0;
    // Mocking stock progression based on historical sales for the line
    return [...productTrend].reverse().map((item) => {
      const point = {
        date: item.date,
        sales: item.sales,
        stock: currentStock,
        rop: rop
      };
      currentStock += item.sales;
      return point;
    }).reverse();
  }, [productTrend, products, selectedProductSku]);

  // Real-time sync via Sockets
  useEffect(() => {
    const socket = io(import.meta.env.VITE_API_URL || 'http://localhost:5000');
    
    socket.on('inventoryUpdated', () => {
      queryClient.invalidateQueries({ queryKey: ['dashboardAnalytics'] });
      queryClient.invalidateQueries({ queryKey: ['enrichedProducts'] });
    });

    socket.on('saleRecorded', () => {
      queryClient.invalidateQueries({ queryKey: ['dashboardAnalytics'] });
      if (selectedProductSku) queryClient.invalidateQueries({ queryKey: ['productAnalytics', selectedProductSku] });
    });

    return () => socket.disconnect();
  }, [queryClient, selectedProductSku]);

  useEffect(() => {
    if (products?.length > 0 && !selectedProductSku) {
      setSelectedProductSku(products[0].sku);
    }
  }, [products, selectedProductSku]);

  const ropMutation = useMutation({
    mutationFn: triggerROPCalibration,
    onSuccess: () => {
      toast.success('Demand intelligence recalibrated!', { icon: '🚀' });
      queryClient.invalidateQueries({ queryKey: ['dashboardAnalytics'] });
      queryClient.invalidateQueries({ queryKey: ['enrichedProducts'] });
    },
    onError: (err) => {
      const msg = err.response?.status === 403 
        ? 'Unauthorized access to calibration service' 
        : (err.response?.data?.message || 'Calibration failed');
      toast.error(msg, { duration: 4000 });
      console.error('[INTELLIGENCE ERROR] 403 - Auth failure:', err);
    }
  });

  const formatCurrency = (val) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val || 0);

  return (
    <div className="min-h-screen bg-slate-50">
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-50 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="bg-primary-600 p-2 rounded-lg"><PackageSearch className="text-white w-5 h-5" /></div>
          <span className="text-lg font-bold text-slate-800 tracking-tight">StockSense <span className="text-primary-600 font-extrabold uppercase text-[10px] bg-primary-50 px-2 py-0.5 rounded border border-primary-100 ml-1">Live Analytics</span></span>
        </div>
        <div className="hidden md:flex items-center gap-6 text-sm font-semibold text-slate-500">
            <button onClick={() => navigate('/dashboard')} className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-sm font-black uppercase transition-all ${window.location.pathname === '/dashboard' ? 'bg-primary-600 text-white shadow-lg shadow-primary-200' : 'text-slate-400 hover:text-primary-600 hover:bg-primary-50'}`}>
              Overview
            </button>
            <button onClick={() => navigate('/analytics')} className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-sm font-black uppercase transition-all ${window.location.pathname === '/analytics' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200' : 'text-slate-400 hover:text-indigo-600 hover:bg-indigo-50'}`}>
              Intelligence
            </button>
            <button onClick={() => navigate('/savings')} className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-sm font-black uppercase transition-all ${window.location.pathname === '/savings' ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-200' : 'text-slate-400 hover:text-emerald-600 hover:bg-emerald-50'}`}>
              Impact
            </button>

           {(user?.role === 'admin' || user?.role === 'manager') && (
             <>
               <button onClick={() => navigate('/purchase-orders')} className="hover:text-primary-600 transition-colors">Procurement</button>
               <button onClick={() => navigate('/products')} className="hover:text-primary-600 transition-colors">Inventory</button>
             </>
           )}
           <button onClick={() => navigate('/sales')} className="text-rose-600 font-bold bg-rose-50 px-3 py-1 rounded-lg">POS</button>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm font-bold text-slate-600 uppercase bg-slate-100 px-3 py-1 rounded-full">{user?.name}</span>
          <button onClick={logout} className="p-2 text-slate-400 hover:text-red-500"><LogOut className="w-5 h-5" /></button>
        </div>
      </nav>

      <main className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        
        {/* Task 1 mapping: Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <StatCard title="Inventory Value" value={formatCurrency(analytics?.inventoryValue)} loading={loadingAnalytics} icon={<IndianRupee className="w-5 h-5 text-emerald-600" />} bgColor="bg-emerald-50" />
          <StatCard title="Sales Value (30D)" value={formatCurrency(analytics?.salesValue30d)} loading={loadingAnalytics} icon={<TrendingUp className="w-5 h-5 text-blue-600" />} bgColor="bg-blue-50" />
          <StatCard title="Items Left" value={analytics?.itemsLeft} loading={loadingAnalytics} icon={<Boxes className="w-5 h-5 text-purple-600" />} bgColor="bg-purple-50" />
          <StatCard title="30D Sales Qty" value={analytics?.salesQty30d} loading={loadingAnalytics} icon={<ShoppingCart className="w-5 h-5 text-indigo-600" />} bgColor="bg-indigo-50" />
          <StatCard title="Expected Restock" value={analytics?.expectedRestock} loading={loadingAnalytics} icon={<FileText className="w-5 h-5 text-amber-600" />} bgColor="bg-amber-50" />
          <StatCard title="Auto Orders Sent" value={analytics?.autoOrdersSent} loading={loadingAnalytics} icon={<Zap className="w-5 h-5 text-yellow-600" />} bgColor="bg-yellow-50" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Detailed Decision Engine */}
          <div className="lg:col-span-2 space-y-8">
            <div className="bg-white rounded-3xl shadow-sm border border-slate-200 p-8">
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h3 className="text-xl font-black text-slate-800 tracking-tight">Demand Intelligence Optimizer</h3>
                  <p className="text-sm text-slate-400 font-medium">Calibrated Replenishment & Stock Out Forecasts</p>
                </div>
                <select 
                  value={selectedProductSku}
                  onChange={(e) => setSelectedProductSku(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-sm font-bold text-slate-700 outline-none"
                >
                  <option value="">Analyze Asset...</option>
                  {products?.map(p => <option key={p.sku} value={p.sku}>{p.name}</option>)}
                </select>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                 {/* Task 6 Metrics */}
                 <div className="md:col-span-1 space-y-4">
                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                       <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Daily Velocity</span>
                       <span className="text-2xl font-black text-indigo-600 block">
                         {products?.find(p => p.sku === selectedProductSku)?.avgDailySales || 0}
                       </span>
                    </div>
                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                       <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Days Left</span>
                       <span className="text-2xl font-black text-rose-600 block">
                         {products?.find(p => p.sku === selectedProductSku)?.days_to_stockout || '∞'}
                       </span>
                    </div>
                    <div className="p-4 bg-primary-900 rounded-2xl text-white shadow-lg">
                       <span className="text-[10px] font-black opacity-60 uppercase tracking-widest block mb-1">Stock / ROP</span>
                       <span className="text-2xl font-black block">
                         {products?.find(p => p.sku === selectedProductSku)?.stock} / {products?.find(p => p.sku === selectedProductSku)?.rop}
                       </span>
                    </div>
                 </div>

                 {/* Task 7: Stock vs ROP Graph */}
                 <div className="md:col-span-3 h-[300px] bg-slate-50/50 rounded-2xl border border-dashed border-slate-200 p-4">
                   {loadingTrend ? (
                     <div className="h-full flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-slate-300" /></div>
                   ) : graphData?.length > 0 ? (
                     <ResponsiveContainer width="100%" height="100%">
                       <LineChart data={graphData}>
                         <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                         <XAxis dataKey="date" hide />
                         <YAxis orientation="right" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
                         <Tooltip contentStyle={{ borderRadius: '12px', border: 'none' }} />
                         <Legend verticalAlign="top" align="right" iconType="circle" />
                         <Line type="monotone" dataKey="stock" name="Active Stock" stroke="#6366f1" strokeWidth={4} dot={false} activeDot={{ r: 6 }} />
                         <Line type="stepAfter" dataKey="rop" name="ROP Threshold" stroke="#f43f5e" strokeWidth={2} strokeDasharray="5 5" dot={false} />
                       </LineChart>
                     </ResponsiveContainer>
                   ) : (
                     <div className="h-full flex flex-col items-center justify-center text-slate-300">
                       <BarChart3 className="w-12 h-12 opacity-20 mb-2" />
                       <p className="text-xs font-black uppercase tracking-widest italic">No Data Collected</p>
                     </div>
                   )}
                 </div>
              </div>
             </div>
            
            {/* Requirement 4: Auto Orders Sent Container */}
            <div className="bg-white rounded-3xl shadow-sm border border-slate-200 mt-8 overflow-hidden flex flex-col">
               <div className="p-6 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-black text-slate-800 tracking-tight flex items-center gap-2">
                      <Truck className="w-5 h-5 text-primary-600" /> Auto Orders Sent
                    </h3>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1 italic">Active Fulfillment Pipeline</p>
                  </div>
                  <div className="flex items-center gap-2">
                     <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                     <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none">Live Sync Ready</span>
                  </div>
               </div>
               <div className="p-4 space-y-3 max-h-[400px] overflow-y-auto bg-white/50">
                  {activePos?.length > 0 ? (
                    activePos.map((order) => (
                      <div key={order._id} className="p-4 bg-white rounded-2xl border border-slate-100 flex items-center justify-between group hover:border-primary-100 transition-all shadow-sm">
                         <div className="flex items-center gap-4">
                            <div className="p-3 bg-slate-50 rounded-xl group-hover:bg-primary-50 transition-colors">
                               <PackageSearch className="w-5 h-5 text-slate-400 group-hover:text-primary-600 transition-colors" />
                            </div>
                            <div>
                               <div className="font-bold text-slate-800 text-sm tracking-tight">{order.productName || order.sku}</div>
                               <div className="text-[10px] text-slate-400 font-bold">PO: {order.po_number || order._id.slice(-8)}</div>
                            </div>
                         </div>
                         <div className="flex items-center gap-6">
                            <div className="text-right">
                               <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Quantity</div>
                               <div className="text-sm font-black text-slate-800">+{order.quantity} units</div>
                            </div>
                            <button 
                               onClick={() => receiveMutation.mutate({ poId: order._id, receivedQty: order.quantity })}
                               disabled={receiveMutation.isPending && receiveMutation.variables?.poId === order._id}
                               className="px-4 py-2 bg-emerald-50 text-emerald-600 border border-emerald-100 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-emerald-600 hover:text-white transition-all shadow-sm active:scale-95 disabled:opacity-50"
                            >
                               {receiveMutation.isPending && receiveMutation.variables?.poId === order._id ? <Loader2 className="w-3 h-3 animate-spin" /> : 'Mark as Received'}
                            </button>
                         </div>
                      </div>
                    ))
                  ) : (
                    <div className="h-32 flex flex-col items-center justify-center text-slate-300">
                       <Boxes className="w-10 h-10 opacity-20 mb-2" />
                       <span className="text-[10px] font-black uppercase tracking-widest italic opacity-60">Fulfillment Pipeline Clear</span>
                    </div>
                  )}
               </div>
            </div>

            <div className="pt-8">
               <button 
                  onClick={() => ropMutation.mutate()}
                  disabled={ropMutation.isPending}
                  className="px-6 py-3 bg-slate-900 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-800 transition-all flex items-center gap-3 disabled:opacity-50"
               >
                 {ropMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4 text-yellow-400" />}
                 Recalibrate Intelligence Engine
               </button>
            </div>
          </div>

          {/* Alert Watchlist */}
          <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden flex flex-col">
            <div className="p-6 border-b border-slate-100 bg-slate-50/50">
              <h3 className="text-lg font-black text-slate-800 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-rose-500" /> Stockout Watchlist
              </h3>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">High Risk Threshold Mismatch</p>
            </div>
            <div className="flex-1 overflow-auto p-4 space-y-3">
               {products?.filter(p => p.stock <= p.rop).map(item => (
                 <div key={item.sku} className="p-4 rounded-2xl border border-slate-100 flex items-center justify-between hover:bg-slate-50 transition-all">
                    <div>
                      <div className="font-black text-slate-800 text-sm">{item.name}</div>
                      <div className="text-[10px] text-slate-400 font-bold">{item.sku}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-black text-rose-600">{item.stock} / {item.rop}</div>
                      <div className="text-[9px] text-slate-400 font-bold uppercase">{item.days_to_stockout}d left</div>
                    </div>
                 </div>
               ))}
               {(!products || products.filter(p => p.stock <= p.rop).length === 0) && (
                 <div className="h-32 flex items-center justify-center text-slate-300 text-xs italic">All stock levels nominal</div>
               )}
            </div>
            <div className="p-6 bg-slate-50 border-t border-slate-100">
               <button onClick={() => navigate('/products')} className="w-full py-4 bg-white border border-slate-200 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-primary-50 transition-colors">Audit Full Catalog</button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

function StatCard({ title, value, loading, icon, bgColor }) {
  return (
    <div className="bg-white rounded-3xl shadow-sm border border-slate-200 p-6 flex flex-col justify-between hover:shadow-lg transition-all">
      <div className="flex items-center justify-between">
        <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-tight w-2/3">{title}</h3>
        <div className={`${bgColor} p-2 rounded-xl`}>{icon}</div>
      </div>
      <div className="mt-4">
        {loading ? <div className="h-6 w-20 bg-slate-100 animate-pulse rounded" /> : <span className="text-xl font-black text-slate-800 tracking-tighter">{value || 0}</span>}
      </div>
    </div>
  );
}
