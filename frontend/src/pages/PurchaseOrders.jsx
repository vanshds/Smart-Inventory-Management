import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  FileText, ArrowLeft, Loader2, PackageSearch, 
  ArrowUpDown, Filter, IndianRupee, ShoppingCart, Clock, ChevronDown, CheckCircle2, Truck, Boxes
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { fetchPurchaseOrders, fetchActivePurchaseOrders, triggerAutoReorder, receivePurchaseOrder } from '../services/poService';

export default function PurchaseOrders() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Mode: 'all' or 'queue'
  const [viewMode, setViewMode] = useState('all'); 
  const [filterType, setFilterType] = useState('all'); 
  const [sortOrder, setSortOrder] = useState('latest'); 
  
  // Queries (Task 4)
  const { data: allPos, isLoading: loadingAll } = useQuery({ 
    queryKey: ['pos'], 
    queryFn: fetchPurchaseOrders,
    enabled: viewMode === 'all'
  });

  const { data: activePos, isLoading: loadingActive } = useQuery({ 
    queryKey: ['activePos'], 
    queryFn: fetchActivePurchaseOrders,
    enabled: viewMode === 'queue'
  });

  const pos = viewMode === 'queue' ? activePos : allPos;
  const isLoading = viewMode === 'queue' ? loadingActive : loadingAll;

  // Mutations (Task 5 & 8)
  const getStatusConfig = (status) => {
    switch (status) {
      case 'pending': return { label: 'Pending Order', color: 'bg-amber-50 text-amber-700 border-amber-200' };
      case 'ordered': return { label: 'Sent', color: 'bg-blue-50 text-blue-700 border-blue-200' };
      case 'received': return { label: '✔ Received', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
      case 'cancelled': return { label: 'Cancelled', color: 'bg-rose-50 text-rose-700 border-rose-200' };
      default: return { label: status, color: 'bg-slate-50 text-slate-700 border-slate-200' };
    }
  };
  const autoGenMutation = useMutation({
    mutationFn: triggerAutoReorder,
    onSuccess: (data) => {
      toast.success(data.message || 'Auto-Procurement triggered!');
      queryClient.invalidateQueries({ queryKey: ['pos'] });
      queryClient.invalidateQueries({ queryKey: ['activePos'] });
      queryClient.invalidateQueries({ queryKey: ['dashboardAnalytics'] });
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Auto-Procurement failed')
  });

  const receiveMutation = useMutation({
    mutationFn: receivePurchaseOrder,
    onSuccess: () => {
      toast.success('Inventory Updated: Stock Received!', { icon: '📦' });
      queryClient.invalidateQueries({ queryKey: ['pos'] });
      queryClient.invalidateQueries({ queryKey: ['activePos'] });
      queryClient.invalidateQueries({ queryKey: ['dashboardAnalytics'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Receiving failed')
  });

  // Filtered + Sorted data
  const processedPOs = useMemo(() => {
    if (!pos) return [];
    let filtered = [...pos];
    if (filterType === 'auto') filtered = filtered.filter(po => po.trigger === 'auto_rop');
    else if (filterType === 'manual') filtered = filtered.filter(po => po.trigger !== 'auto_rop');

    filtered.sort((a, b) => {
      if (sortOrder === 'latest') return new Date(b.createdAt) - new Date(a.createdAt);
      if (sortOrder === 'oldest') return new Date(a.createdAt) - new Date(b.createdAt);
      return 0;
    });
    return filtered;
  }, [pos, filterType, sortOrder]);

  const stats = useMemo(() => {
    const base = activePos || [];
    return {
      activeCount: base.length,
      activeValue: base.reduce((s, p) => s + (p.total || p.totalPrice || 0), 0)
    };
  }, [activePos]);

  const formatCurrency = (val) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val || 0);

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      <nav className="bg-white/80 backdrop-blur-md border-b border-slate-200 sticky top-0 z-40 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate('/dashboard')} className="p-2 hover:bg-slate-100 rounded-lg"><ArrowLeft className="w-5 h-5 text-slate-500" /></button>
          <div className="flex items-center gap-2">
            <div className="bg-primary-900 p-2 rounded-lg"><Truck className="text-white w-5 h-5" /></div>
            <span className="text-lg font-bold tracking-tight text-slate-800">Supply Pipeline</span>
          </div>
        </div>
        <button 
           onClick={() => autoGenMutation.mutate()} 
           disabled={autoGenMutation.isPending} 
           className="px-6 py-2.5 bg-primary-600 text-white rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-primary-700 transition-all shadow-lg shadow-primary-100 disabled:opacity-50 flex items-center gap-2"
        >
          {autoGenMutation.isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : <PackageSearch className="w-3 h-3" />}
          Run Auto-Engine
        </button>
      </nav>

      <main className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 mt-8 space-y-8">
        
        {/* Fulfillment Modes (Active Queue vs Archive) */}
        <div className="flex items-center justify-between bg-white p-2 rounded-2xl border border-slate-200 shadow-sm max-w-fit">
           <button 
              onClick={() => setViewMode('queue')}
              className={`px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${viewMode === 'queue' ? 'bg-slate-900 text-white shadow-xl' : 'text-slate-400 hover:bg-slate-50'}`}
           >
             Order Queue ({stats.activeCount})
           </button>
           <button 
              onClick={() => setViewMode('all')}
              className={`px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${viewMode === 'all' ? 'bg-slate-900 text-white shadow-xl' : 'text-slate-400 hover:bg-slate-50'}`}
           >
             All Pipelines
           </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
             {isLoading ? (
               <div className="h-64 flex items-center justify-center bg-white rounded-3xl border border-slate-200"><Loader2 className="w-8 h-8 animate-spin text-slate-200" /></div>
             ) : processedPOs.length === 0 ? (
               <div className="bg-white rounded-[32px] p-16 text-center border border-dashed border-slate-200">
                  <ShoppingCart className="w-12 h-12 text-slate-200 mx-auto mb-4" />
                  <h3 className="text-xl font-black text-slate-800 tracking-tight">Pipeline Clear</h3>
                  <p className="text-sm text-slate-400 font-bold uppercase mt-1">No active shipments in transit</p>
               </div>
             ) : (
               <div className="grid grid-cols-1 gap-4">
                 {processedPOs.map(po => (
                   <OrderCard 
                      key={po._id} 
                      po={po} 
                      onReceive={(qty) => receiveMutation.mutate({ poId: po._id, receivedQty: qty })}
                      isReceiving={receiveMutation.isPending && receiveMutation.variables?.poId === po._id}
                   />
                 ))}
               </div>
             )}
          </div>

          <div className="space-y-6">
             <div className="bg-slate-900 rounded-[32px] p-8 text-white shadow-2xl shadow-slate-200 relative overflow-hidden">
                <Boxes className="absolute -right-4 -bottom-4 w-32 h-32 opacity-10" />
                <div className="relative z-10">
                   <div className="text-[10px] font-black opacity-60 uppercase tracking-widest mb-1">Queue Commitment</div>
                   <div className="text-4xl font-black tracking-tighter mb-4">{formatCurrency(stats.activeValue)}</div>
                   <div className="flex items-center gap-2">
                      <div className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                      <span className="text-[10px] font-bold uppercase tracking-widest opacity-80">{stats.activeCount} Pending Assets</span>
                   </div>
                </div>
             </div>
             
             <div className="bg-white rounded-[32px] p-6 border border-slate-200">
                <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Pipeline Logic</h4>
                <div className="space-y-4">
                   <LogicStep label="Auto Check" value="Enabled" />
                   <LogicStep label="Duplicate Prevention" value="Active" />
                   <LogicStep label="Status Focus" value="Sent/Ordered" />
                </div>
             </div>
          </div>
        </div>
      </main>
    </div>
  );
}

function OrderCard({ po, onReceive, isReceiving }) {
  const [qty, setQty] = useState(po.quantity);

  return (
    <div className="bg-white p-6 rounded-[32px] border border-slate-200 hover:shadow-xl hover:shadow-slate-100 transition-all flex items-center justify-between group">
       <div className="flex items-center gap-6">
          <div className="bg-slate-50 p-4 rounded-3xl border border-slate-100 group-hover:bg-primary-50 transition-colors">
             <Truck className="w-8 h-8 text-slate-400 group-hover:text-primary-600 transition-colors" />
          </div>
          <div>
             <div className="flex items-center gap-2 mb-1">
                <span className="text-lg font-black text-slate-800 tracking-tight">{po.po_number}</span>
                <span className={`text-[8px] font-black px-2 py-0.5 rounded uppercase ${po.trigger === 'auto_rop' ? 'bg-emerald-50 text-emerald-600' : 'bg-blue-50 text-blue-600'}`}>
                  {po.trigger === 'auto_rop' ? 'Autonomous' : 'Manual'}
                </span>
             </div>
             <div className="font-bold text-slate-500 text-sm">{po.productName || po.sku}</div>
             <div className="text-[10px] text-slate-400 font-black uppercase mt-1 tracking-wider">{po.supplier_id?.name || 'Local Supplier'}</div>
          </div>
       </div>

       <div className="flex items-center gap-8">
          <div className="text-right">
             <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Batch Value</div>
             <div className="text-xl font-black text-slate-800">{new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(po.totalPrice || po.total)}</div>
          </div>
          
          <div className="flex items-center gap-2 bg-slate-50 p-2 rounded-2xl border border-slate-100">
             {po.status === 'received' ? (
                <div className="px-6 py-3 flex items-center gap-2 text-emerald-600 font-black text-[10px] uppercase tracking-widest">
                   <CheckCircle2 className="w-4 h-4" /> Received
                </div>
             ) : (
               <>
                 <div className="px-3">
                    <div className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Qty</div>
                    <input 
                       type="number"
                       value={qty}
                       onChange={(e) => setQty(Number(e.target.value))}
                       className="w-12 bg-transparent font-black text-slate-800 outline-none text-sm"
                    />
                 </div>
                 <button 
                    onClick={() => onReceive(qty)} 
                    disabled={isReceiving}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-emerald-100 transition-all flex items-center gap-2 active:scale-95 disabled:opacity-50"
                 >
                    {isReceiving ? <Loader2 className="w-3 h-3 animate-spin" /> : <CheckCircle2 className="w-3 h-3" />}
                    Receive
                 </button>
               </>
             )}
          </div>
       </div>
    </div>
  );
}

function LogicStep({ label, value }) {
  return (
    <div className="flex items-center justify-between text-[10px] font-bold">
       <span className="text-slate-400 uppercase tracking-widest">{label}</span>
       <span className="text-slate-900 bg-slate-50 px-2 py-1 rounded border border-slate-100">{value}</span>
    </div>
  );
}
