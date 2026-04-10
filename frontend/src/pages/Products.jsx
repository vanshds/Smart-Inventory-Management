import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  Package, IndianRupee, Plus, Loader2, ArrowLeft, 
  Search, Filter, Edit3, Trash2, ArrowRightCircle, AlertCircle
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { getProducts, addStock } from '../services/productService';

export default function Products() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [isStockInModalOpen, setIsStockInModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [stockInQty, setStockInQty] = useState(0);

  const { data: products, isLoading } = useQuery({ queryKey: ['products'], queryFn: getProducts });

  const stockInMutation = useMutation({
    mutationFn: addStock,
    onSuccess: () => {
      toast.success('Stock added successfully!');
      setIsStockInModalOpen(false);
      setStockInQty(0);
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['summary'] });
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to update stock')
  });

  const filteredProducts = products?.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    p.sku.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleStockIn = (e) => {
    e.preventDefault();
    if (!selectedProduct || stockInQty <= 0) return toast.error('Check quantity');
    stockInMutation.mutate({ sku: selectedProduct.sku, quantity: stockInQty });
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-40 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate('/dashboard')} className="p-2 hover:bg-slate-100 rounded-lg transition-colors">
            <ArrowLeft className="w-5 h-5 text-slate-500" />
          </button>
          <div className="flex items-center gap-2">
            <div className="bg-indigo-600 p-1.5 rounded-lg">
              <Package className="text-white w-5 h-5" />
            </div>
            <span className="text-lg font-bold text-slate-800 tracking-tight">Product Catalog</span>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 mt-8 space-y-6">
        {/* Module 4 Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-slate-900">Inventory Management</h1>
            <p className="text-sm text-slate-400 font-medium">Real-time stock monitoring & direct supply input gateway.</p>
          </div>
          <div className="flex items-center gap-3">
             <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input 
                   type="text" 
                   value={searchTerm}
                   onChange={e => setSearchTerm(e.target.value)}
                   placeholder="Search SKU or Name..."
                   className="pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 outline-none w-[250px]"
                />
             </div>
             <button className="p-2.5 bg-white border border-slate-200 rounded-xl hover:bg-slate-50"><Filter className="w-4 h-4 text-slate-600" /></button>
          </div>
        </div>

        {/* Product Grid */}
        {isLoading ? (
          <div className="h-64 flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-indigo-300" /></div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProducts?.map(p => (
              <div key={p._id} className="bg-white rounded-3xl border border-slate-200 p-6 hover:shadow-xl hover:shadow-slate-200/50 transition-all flex flex-col justify-between group">
                <div className="space-y-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="text-[10px] font-black bg-slate-100 text-slate-400 px-2 py-0.5 rounded uppercase tracking-widest">{p.sku}</div>
                      <h3 className="text-lg font-black text-slate-800 mt-2 line-clamp-1">{p.name}</h3>
                    </div>
                    <div className={`p-2 rounded-xl ${p.stock <= p.rop ? 'bg-rose-50' : 'bg-emerald-50'}`}>
                       <Package className={`w-5 h-5 ${p.stock <= p.rop ? 'text-rose-600' : 'text-emerald-600'}`} />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 bg-slate-50/50 rounded-2xl border border-slate-100">
                      <div className="text-[10px] font-bold text-slate-400 uppercase mb-1">Stock Level</div>
                      <div className={`text-xl font-black ${p.stock <= p.rop ? 'text-rose-600' : 'text-slate-900'}`}>{p.stock}</div>
                    </div>
                    <div className="p-3 bg-slate-50/50 rounded-2xl border border-slate-100">
                      <div className="text-[10px] font-bold text-slate-400 uppercase mb-1">ROP Threshold</div>
                      <div className="text-xl font-black text-indigo-600">{p.rop || 0}</div>
                    </div>
                  </div>

                  {p.stock <= p.rop && (
                    <div className="flex items-center gap-2 text-[10px] font-bold text-rose-500 bg-rose-50 px-3 py-1.5 rounded-lg border border-rose-100 animate-pulse">
                       <AlertCircle className="w-3 h-3" /> THRESHOLD BREACHED: REORDER TRIGGERED (ROP: {p.rop})
                    </div>
                  )}
                </div>

                <div className="mt-8 flex gap-2">
                   <button 
                     onClick={() => {
                        setSelectedProduct(p);
                        setIsStockInModalOpen(true);
                     }}
                     className="flex-1 py-3 bg-indigo-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-900 transition-colors flex items-center justify-center gap-2"
                   >
                     🚀 Stock In
                   </button>
                   <button className="p-3 bg-slate-50 border border-slate-200 rounded-2xl text-slate-400 hover:text-indigo-600 hover:border-indigo-100 transition-colors"><Edit3 className="w-4 h-4" /></button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Module 4: Simple Stock-In Portal Modal */}
      {isStockInModalOpen && (
        <div className="fixed inset-0 z-[100] bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
           <div className="bg-white rounded-[40px] shadow-2xl w-full max-w-md p-8 relative animate-in zoom-in-95 duration-200">
              <div className="mb-8">
                <div className="w-16 h-16 bg-indigo-100 rounded-3xl flex items-center justify-center mb-4">
                   <Plus className="w-8 h-8 text-indigo-600" />
                </div>
                <h3 className="text-2xl font-black text-slate-900">Direct Inventory Input</h3>
                <p className="text-sm text-slate-400 font-medium">Incrementing stock for <span className="text-indigo-600 font-bold">{selectedProduct?.name}</span></p>
              </div>

              <form onSubmit={handleStockIn} className="space-y-6">
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">Arrival Quantity</label>
                  <input 
                    type="number" 
                    autoFocus
                    value={stockInQty}
                    onChange={e => setStockInQty(parseInt(e.target.value) || 0)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-6 text-3xl font-black text-indigo-600 focus:ring-4 focus:ring-indigo-50 focus:border-indigo-400 outline-none"
                  />
                </div>

                <div className="flex gap-4">
                  <button 
                    type="button"
                    onClick={() => setIsStockInModalOpen(false)}
                    className="flex-1 py-4 text-slate-500 font-bold uppercase tracking-widest text-xs hover:bg-slate-50 rounded-2xl transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    disabled={stockInMutation.isPending || stockInQty <= 0}
                    className="flex-[2] py-4 bg-indigo-600 text-white rounded-2xl font-black uppercase tracking-widest text-xs shadow-xl shadow-indigo-100 hover:bg-slate-900 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {stockInMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRightCircle className="w-4 h-4" />}
                    Confirm Entry
                  </button>
                </div>
              </form>
           </div>
        </div>
      )}
    </div>
  );
}
