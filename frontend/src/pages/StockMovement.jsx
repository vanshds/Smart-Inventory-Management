import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  History, ArrowLeft, Loader2, Package, Tag, ArrowUpRight, 
  ArrowDownLeft, AlertCircle, Info
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import api from '../services/api';

const fetchProducts = async () => {
    const { data } = await api.get('/products');
    return data.data;
};

export default function StockMovement() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState({
    product_id: '',
    type: 'sale',
    quantity: 1,
    notes: ''
  });

  const { data: products } = useQuery({ queryKey: ['products'], queryFn: fetchProducts });

  const mutation = useMutation({
    mutationFn: (data) => api.post('/stock/record', data),
    onSuccess: () => {
      toast.success('Stock movement recorded successfully');
      setFormData({ product_id: '', type: 'sale', quantity: 1, notes: '' });
      queryClient.invalidateQueries(['summary']);
      queryClient.invalidateQueries(['lowStock']);
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to record movement')
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.product_id) return toast.error('Please select a product');
    mutation.mutate(formData);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <nav className="bg-white/80 backdrop-blur-md border-b border-slate-200 sticky top-0 z-40 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate('/dashboard')} className="p-2 hover:bg-slate-100 rounded-lg transition-colors">
            <ArrowLeft className="w-5 h-5 text-slate-500" />
          </button>
          <div className="flex items-center gap-2">
            <div className="bg-indigo-600 p-2 rounded-lg">
              <History className="text-white w-5 h-5" />
            </div>
            <span className="text-lg font-bold text-slate-800">Direct Stock Ledger</span>
          </div>
        </div>
      </nav>

      <main className="max-w-3xl mx-auto w-full px-4 sm:px-6 lg:px-8 mt-12 mb-12">
        <div className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
          <div className="p-8 bg-slate-900 text-white">
            <h1 className="text-2xl font-bold">Record Transaction</h1>
            <p className="text-slate-400 text-sm mt-1">Manual stock entry will atomically update your dashboard intelligence.</p>
          </div>
          
          <form onSubmit={handleSubmit} className="p-8 space-y-6">
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-700 flex items-center gap-2">
                <Package className="w-4 h-4" /> Select Product
              </label>
              <select 
                value={formData.product_id}
                onChange={(e) => setFormData({...formData, product_id: e.target.value})}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-indigo-500 transition-all outline-none"
              >
                <option value="">Choose item from inventory...</option>
                {products?.map(p => (
                  <option key={p._id} value={p._id}>{p.name} ({p.sku})</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
               <div className="space-y-2">
                 <label className="text-sm font-bold text-slate-700 flex items-center gap-2">
                    <Tag className="w-4 h-4" /> Movement Type
                 </label>
                 <div className="grid grid-cols-2 gap-2">
                    <button 
                      type="button"
                      onClick={() => setFormData({...formData, type: 'sale'})}
                      className={`py-3 px-4 rounded-xl border flex items-center justify-center gap-2 transition-all ${formData.type === 'sale' ? 'bg-rose-50 border-rose-200 text-rose-600 ring-2 ring-rose-200' : 'bg-white border-slate-200 text-slate-400'}`}
                    >
                      <ArrowUpRight className="w-4 h-4" /> Sale
                    </button>
                    <button 
                      type="button"
                      onClick={() => setFormData({...formData, type: 'restock'})}
                      className={`py-3 px-4 rounded-xl border flex items-center justify-center gap-2 transition-all ${formData.type === 'restock' ? 'bg-emerald-50 border-emerald-200 text-emerald-600 ring-2 ring-emerald-200' : 'bg-white border-slate-200 text-slate-400'}`}
                    >
                      <ArrowDownLeft className="w-4 h-4" /> Restock
                    </button>
                 </div>
               </div>
               <div className="space-y-2">
                 <label className="text-sm font-bold text-slate-700 mb-2 block">Quantity</label>
                 <input 
                   type="number"
                   min="1"
                   value={formData.quantity}
                   onChange={(e) => setFormData({...formData, quantity: parseInt(e.target.value)})}
                   className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-indigo-500 transition-all outline-none"
                 />
               </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-700">Reference Notes</label>
              <textarea 
                 value={formData.notes}
                 onChange={(e) => setFormData({...formData, notes: e.target.value})}
                 placeholder="e.g. Counter sale, Manual correction, Damage return..."
                 className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 min-h-[100px] outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="bg-indigo-50 p-4 rounded-xl flex gap-3 items-start border border-indigo-100">
               <Info className="w-5 h-5 text-indigo-500 shrink-0 mt-0.5" />
               <p className="text-xs text-indigo-700 leading-relaxed font-medium">
                 This transaction will be recorded in the append-only ledger. The system will recalculate your "Days to Stockout" and "ROP" based on this new point of demand.
               </p>
            </div>

            <button 
              type="submit"
              disabled={mutation.isPending}
              className="w-full py-4 bg-indigo-600 text-white rounded-xl font-bold text-lg hover:bg-slate-900 transition-all shadow-lg hover:shadow-indigo-200 flex items-center justify-center gap-2"
            >
              {mutation.isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : null}
              COMMIT TO LEDGER
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
