import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ShoppingCart, Package, ArrowLeft, Loader2, CreditCard, User, History, Tag, AlertCircle, TrendingUp, Clock, Truck, Boxes, Plus, Trash2, Search, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { getProducts, createProduct, deleteProduct } from '../services/productService';
import { recordSale, getSalesHistory } from '../services/salesService';
import { fetchActivePurchaseOrders, receivePurchaseOrder } from '../services/poService';

export default function SalesEntry() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState({ sku: '', quantity: 1, notes: '' });
  const [searchTerm, setSearchTerm] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newProduct, setNewProduct] = useState({
    name: '', sku: '', category: 'General', selling_price: '', cost_price: '', current_stock: '', avg_daily_sales: ''
  });

  const { data: products, isLoading: productsLoading } = useQuery({ queryKey: ['products'], queryFn: getProducts });
  const { data: sales, isLoading: salesLoading } = useQuery({ queryKey: ['sales'], queryFn: getSalesHistory });
  const { data: activePos, isLoading: activePosLoading } = useQuery({ queryKey: ['pos'], queryFn: fetchActivePurchaseOrders });

  const receiveMutation = useMutation({
    mutationFn: receivePurchaseOrder,
    onSuccess: () => {
      toast.success('Inventory Updated Successfully!');
      queryClient.invalidateQueries({ queryKey: ['pos'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
    onError: () => toast.error('Failed to update stock')
  });

  const saleMutation = useMutation({
    mutationFn: recordSale,
    onSuccess: (data) => {
      toast.success(`Sale recorded! Total: ₹${data.total?.toLocaleString()}`);
      setFormData({ sku: '', quantity: 1, notes: '' });
      queryClient.invalidateQueries({ queryKey: ['summary'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['sales'] });
      queryClient.invalidateQueries({ queryKey: ['pos'] });
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to record sale')
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.sku) return toast.error('Please select a product');
    saleMutation.mutate(formData);
  };

  const addProductMutation = useMutation({
    mutationFn: createProduct,
    onSuccess: () => {
      toast.success('Product Added Successfully');
      setIsAddModalOpen(false);
      setNewProduct({ name: '', sku: '', category: 'General', selling_price: '', cost_price: '', current_stock: '', avg_daily_sales: '' });
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to add product')
  });

  const handleAddSubmit = (e) => {
    e.preventDefault();
    addProductMutation.mutate(newProduct);
  };

  const deleteProductMutation = useMutation({
    mutationFn: deleteProduct,
    onSuccess: () => {
      toast.success('Product Deleted');
      if (formData.sku) setFormData({ sku: '', quantity: 1, notes: '' });
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to delete product')
  });

  const handleDelete = (p, e) => {
    e.stopPropagation();
    if (window.confirm(`Are you sure you want to delete ${p.name}?`)) {
       deleteProductMutation.mutate(p._id || p.sku);
    }
  };

  const filteredProducts = products?.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    p.sku.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const selectedProduct = products?.find(p => p.sku === formData.sku);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-40 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate('/dashboard')} className="p-2 hover:bg-slate-100 rounded-lg transition-colors">
            <ArrowLeft className="w-5 h-5 text-slate-500" />
          </button>
          <div className="flex items-center gap-2">
            <div className="bg-rose-600 p-1.5 rounded-lg shadow-lg shadow-rose-200">
              <ShoppingCart className="text-white w-5 h-5" />
            </div>
            <span className="text-lg font-bold text-slate-800 tracking-tight">Counter Sales Portal</span>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 mt-10 mb-12 space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Entry Form */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-3xl shadow-xl border border-slate-200 overflow-hidden">
              <div className="p-8 bg-slate-900 text-white relative overflow-hidden">
                 <div className="relative z-10">
                   <h1 className="text-2xl font-bold">New Sale Transaction</h1>
                   <p className="text-slate-400 text-sm mt-1">Real-time inventory deduction & demand recalibration on commit.</p>
                 </div>
                 <TrendingUp className="absolute right-[-20px] bottom-[-20px] w-48 h-48 text-white/5 rotate-12" />
              </div>
              
              <form onSubmit={handleSubmit} className="p-8 space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <label className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                        <Package className="w-3 h-3" /> Select Product
                      </label>
                      <button 
                         type="button" 
                         onClick={() => setIsAddModalOpen(true)}
                         className="flex items-center gap-1 text-[10px] font-black uppercase tracking-widest bg-rose-100 text-rose-600 px-3 py-1.5 rounded-lg hover:bg-rose-200 transition-colors"
                      >
                         <Plus className="w-3 h-3" /> Add Item
                      </button>
                    </div>
                    
                    <div className="relative">
                       <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                       <input 
                         type="text"
                         value={searchTerm}
                         onChange={(e) => setSearchTerm(e.target.value)}
                         placeholder="Search inventory..."
                         className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 pl-12 focus:ring-4 focus:ring-rose-100 focus:border-rose-400 transition-all outline-none text-sm font-bold text-slate-800"
                       />
                    </div>

                    <div className="h-48 overflow-y-auto space-y-2 pr-2 custom-scrollbar">
                      {productsLoading ? (
                        <div className="p-4 text-center"><Loader2 className="w-5 h-5 animate-spin mx-auto text-slate-400" /></div>
                      ) : filteredProducts?.length === 0 ? (
                        <div className="p-4 text-center text-sm font-medium text-slate-400 italic">No products found.</div>
                      ) : (
                        filteredProducts?.map(p => (
                          <div 
                             key={p.sku} 
                             onClick={() => setFormData({...formData, sku: p.sku})}
                             className={`flex items-center justify-between p-4 rounded-xl border cursor-pointer transition-all ${formData.sku === p.sku ? 'bg-rose-50 border-rose-500 shadow-sm shadow-rose-100' : 'bg-white border-slate-200 hover:border-rose-300'}`}
                          >
                             <div>
                               <div className="text-sm font-bold text-slate-800 line-clamp-1">{p.name}</div>
                               <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">{p.sku} • Stock: <span className={p.stock > 0 ? 'text-emerald-500' : 'text-rose-500'}>{p.stock}</span></div>
                             </div>
                             <button
                               type="button"
                               onClick={(e) => handleDelete(p, e)}
                               className="p-2 text-slate-300 hover:text-rose-600 hover:bg-rose-100 rounded-lg transition-colors"
                             >
                               <Trash2 className="w-4 h-4" />
                             </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest mb-2 block">Quantity Sold</label>
                    <div className="relative">
                      <input 
                        type="number"
                        min="1"
                        value={formData.quantity}
                        onChange={(e) => setFormData({...formData, quantity: parseInt(e.target.value) || 0})}
                        className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 focus:ring-4 focus:ring-rose-100 focus:border-rose-400 transition-all outline-none text-xl font-bold text-slate-800 pl-12"
                      />
                      <Tag className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    </div>
                  </div>
                </div>

                <button 
                  type="submit"
                  disabled={saleMutation.isPending || !formData.sku}
                  className="w-full py-5 bg-rose-600 text-white rounded-2xl font-black text-lg hover:bg-slate-900 transition-all shadow-xl shadow-rose-200 flex items-center justify-center gap-3 disabled:opacity-50"
                >
                  {saleMutation.isPending ? <Loader2 className="w-6 h-6 animate-spin" /> : <CreditCard className="w-6 h-6" />}
                  COMPLETE TRANSACTION
                </button>
              </form>
            </div>
          </div>

          {/* Right Summary */}
          <div className="space-y-6">
            <div className="bg-white rounded-3xl shadow-lg border border-slate-200 p-6">
              <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                <History className="w-5 h-5 text-rose-500" /> Transaction Summary
              </h3>
              
              {selectedProduct ? (
                <div className="space-y-4">
                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex justify-between items-center">
                    <span className="text-xs font-black text-slate-400 uppercase">Unit Price</span>
                    <span className="text-xl font-black text-slate-900">₹{selectedProduct.sellingPrice?.toLocaleString()}</span>
                  </div>

                  <div className="p-6 bg-rose-50 rounded-2xl border border-rose-100 flex flex-col items-center">
                    <div className="text-[10px] font-black text-rose-600 uppercase mb-1">Total Payable</div>
                    <div className="text-4xl font-black text-rose-600 tracking-tighter">
                      ₹{(selectedProduct.sellingPrice * formData.quantity).toLocaleString()}
                    </div>
                  </div>

                  <div className="pt-4 space-y-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-500 font-medium">Availability:</span>
                      <span className="font-bold text-slate-800">{selectedProduct.stock} pcs</span>
                    </div>
                    <div className="flex justify-between text-sm border-b border-slate-100 pb-3">
                      <span className="text-slate-500 font-medium">Post-Sale Stock:</span>
                      <span className={`font-bold ${selectedProduct.stock - formData.quantity <= selectedProduct.reorder_point ? 'text-rose-600' : 'text-emerald-600'}`}>
                        {selectedProduct.stock - formData.quantity} pcs
                      </span>
                    </div>
                    
                    {selectedProduct.stock - formData.quantity <= selectedProduct.reorder_point && (
                      <div className="bg-amber-50 p-4 rounded-xl border border-amber-100 flex gap-3 italic text-[10px] text-amber-700 font-bold">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        Sale triggers Low Stock threshold. Autonomous PO will be queued.
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="py-12 text-center text-slate-400 italic text-sm font-medium">
                  Select a product to view calculations.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Module 3: POS History Table */}
        <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-lg font-black text-slate-800 flex items-center gap-2">
              <History className="w-5 h-5 text-rose-500 font-black" /> Sales History Ledger
            </h3>
            <span className="text-[10px] font-black bg-slate-100 text-slate-400 px-3 py-1 rounded-full uppercase tracking-widest">Latest First</span>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50/50">
                  <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Product</th>
                  <th className="px-4 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">SKU</th>
                  <th className="px-4 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Qty</th>
                  <th className="px-4 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Total ₹</th>
                  <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Date & Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {salesLoading ? (
                  <tr><td colSpan="5" className="px-8 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-slate-200" /></td></tr>
                ) : sales?.length === 0 ? (
                  <tr><td colSpan="5" className="px-8 py-12 text-center text-slate-400 italic font-medium">No sales recorded today.</td></tr>
                ) : (
                  sales?.map((sale) => (
                    <tr key={sale._id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-8 py-4 font-bold text-slate-900">{sale.productName}</td>
                      <td className="px-4 py-4 font-mono text-xs text-slate-400">{sale.sku}</td>
                      <td className="px-4 py-4 text-center font-black text-slate-700">{sale.quantity}</td>
                      <td className="px-4 py-4 text-right font-black text-rose-600">₹{sale.total?.toLocaleString()}</td>
                      <td className="px-8 py-4 text-right text-xs text-slate-500">
                        <div className="font-bold">{new Date(sale.date).toLocaleDateString()}</div>
                        <div className="text-[10px] opacity-60 flex justify-end gap-1"><Clock className="w-3 h-3" /> {new Date(sale.date).toLocaleTimeString()}</div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Requirement 5: Incoming Stock Queue */}
        <div className="mt-8 bg-slate-900 rounded-[32px] shadow-2xl overflow-hidden border border-slate-800">
          <div className="px-8 py-6 border-b border-white/10 flex items-center justify-between bg-gradient-to-r from-slate-900 to-slate-800">
            <div className="flex items-center gap-3">
              <div className="bg-rose-500 p-2 rounded-xl shadow-lg shadow-rose-500/20">
                <Truck className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-black text-white italic tracking-tight uppercase">Incoming Shipments Queue</h3>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5 opacity-60">Fulfillment Pipeline Live Sync</p>
              </div>
            </div>
            {activePos?.length > 0 && (
               <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest leading-none">Awaiting Delivery</span>
               </div>
            )}
          </div>
          
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 bg-slate-900/40">
            {activePosLoading ? (
              <div className="col-span-full py-12 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-slate-500" /></div>
            ) : activePos?.length > 0 ? (
              activePos.map((item) => (
                <div key={item._id} className="bg-slate-800/40 backdrop-blur-sm p-5 rounded-2xl border border-white/5 flex flex-col justify-between hover:border-rose-500/30 transition-all group">
                   <div className="flex justify-between items-start mb-4">
                      <div>
                        <div className="font-black text-white text-sm tracking-tight mb-0.5">{item.productName || item.sku}</div>
                        <div className="text-[10px] text-slate-500 font-bold uppercase tracking-tighter">Reference: PO-{item.po_number || item._id.slice(-6)}</div>
                      </div>
                      <div className="bg-emerald-500/10 px-3 py-1 rounded-lg text-emerald-400 text-xs font-black border border-emerald-500/20">+{item.quantity} Qty</div>
                   </div>
                   <button 
                      onClick={() => receiveMutation.mutate({ poId: item._id, receivedQty: item.quantity })}
                      disabled={receiveMutation.isPending}
                      className="w-full py-3 bg-white text-slate-900 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-rose-600 hover:text-white transition-all shadow-lg active:scale-95 disabled:opacity-50"
                   >
                      {receiveMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mx-auto text-slate-400" /> : 'Confirm Reception & Update Stock'}
                   </button>
                </div>
              ))
            ) : (
               <div className="col-span-full py-12 text-center text-slate-500 italic text-xs font-bold uppercase tracking-widest opacity-40">
                  <Boxes className="w-8 h-8 mx-auto mb-2 opacity-20" />
                  All requisitioned stock has been delivered
               </div>
            )}
          </div>
        </div>
      </main>

      {/* Add Product Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-[100] bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-[32px] shadow-2xl w-full max-w-2xl p-8 relative animate-in zoom-in-95 duration-200">
            <button 
              onClick={() => setIsAddModalOpen(false)}
              className="absolute top-6 right-6 p-2 text-slate-400 hover:text-slate-700 bg-slate-50 hover:bg-slate-100 rounded-full transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            
            <div className="mb-8">
              <div className="flex items-center gap-3 mb-2">
                <div className="bg-rose-100 p-2 rounded-xl text-rose-600">
                  <Package className="w-6 h-6" />
                </div>
                <h3 className="text-2xl font-black text-slate-900">Add New Product</h3>
              </div>
              <p className="text-sm text-slate-400 font-medium">Instantly add a new SKU to inventory. Available immediately for POS and analytics.</p>
            </div>

            <form onSubmit={handleAddSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Product Name *</label>
                  <input required type="text" value={newProduct.name} onChange={e => setNewProduct({...newProduct, name: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-bold outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-100" placeholder="e.g. Wireless Mouse" />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">SKU Code *</label>
                  <input required type="text" value={newProduct.sku} onChange={e => setNewProduct({...newProduct, sku: e.target.value.toUpperCase()})} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-bold outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-100 uppercase" placeholder="e.g. WMS-01" />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Selling Price (₹) *</label>
                  <input required type="number" step="0.01" min="0" value={newProduct.selling_price} onChange={e => setNewProduct({...newProduct, selling_price: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-bold outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-100" />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Purchase Cost (₹) *</label>
                  <input required type="number" step="0.01" min="0" value={newProduct.cost_price} onChange={e => setNewProduct({...newProduct, cost_price: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-bold outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-100" />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Initial Stock *</label>
                  <input required type="number" min="0" value={newProduct.current_stock} onChange={e => setNewProduct({...newProduct, current_stock: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-bold outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-100" />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Daily Velocity (Optional)</label>
                  <input type="number" step="0.1" min="0" value={newProduct.avg_daily_sales} onChange={e => setNewProduct({...newProduct, avg_daily_sales: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-bold outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-100" placeholder="e.g. 1.5" />
                </div>
              </div>

              <div className="pt-4 flex gap-4">
                <button type="button" onClick={() => setIsAddModalOpen(false)} className="flex-1 py-4 text-slate-500 font-bold uppercase tracking-widest text-xs hover:bg-slate-50 rounded-2xl transition-all">Cancel</button>
                <button type="submit" disabled={addProductMutation.isPending} className="flex-[2] py-4 bg-rose-600 text-white rounded-2xl font-black uppercase tracking-widest text-xs shadow-xl shadow-rose-100 hover:bg-slate-900 transition-all flex items-center justify-center gap-2 disabled:opacity-50">
                  {addProductMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} Create Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
