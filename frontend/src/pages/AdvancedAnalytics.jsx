import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, Legend
} from 'recharts';
import { 
  TrendingUp, ArrowLeft, Target, ShieldAlert, Zap, BarChart3, 
  ArrowUpRight, Info, AlertTriangle, Layers, Loader2, IndianRupee, 
  Wallet, PieChart as PieChartIcon, TrendingDown, Clock, Activity,
  Scale, Box, Archive, MousePointer2
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getEnrichedProducts, getEfficiencyMetrics } from '../services/dashboardService';

const Loader = () => (
  <div className="min-h-screen bg-slate-50 flex items-center justify-center">
    <div className="flex flex-col items-center gap-4">
      <Loader2 className="w-12 h-12 text-indigo-600 animate-spin" />
      <span className="text-sm font-black text-slate-400 uppercase tracking-widest leading-none">Synthesizing Decision Matrix...</span>
    </div>
  </div>
);

const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#f43f5e', '#8b5cf6', '#06b6d4'];

export default function AdvancedAnalytics() {
  const navigate = useNavigate();
  
  const { data: products, isLoading: productsLoading } = useQuery({ 
    queryKey: ['enrichedProducts'], 
    queryFn: getEnrichedProducts 
  });

  const { data: efficiency, isLoading: efficiencyLoading } = useQuery({
    queryKey: ['efficiencyMetrics'],
    queryFn: getEfficiencyMetrics,
    initialData: { reorderEfficiency: 92, avgLeadTime: 4.2, preventedStockouts: 24 }
  });

  const stats = useMemo(() => {
    if (!products) return null;

    // 1. Core Calculations & Classifications
    let productStats = products.map(p => {
      const dailyVelocity = p.avgDailySales || p.avg_daily_sales || 0;
      const yearlyUnits = Math.round(dailyVelocity * 365);
      const sellingPrice = p.selling_price || 0;
      const purchaseCost = p.cost_price || 0;
      
      const projectedRevenue = Math.round(yearlyUnits * sellingPrice);
      const projectedCost = Math.round(yearlyUnits * purchaseCost);
      const projectedProfit = projectedRevenue - projectedCost;
      const profitMargin = projectedRevenue > 0 ? (projectedProfit / projectedRevenue) * 100 : 0;
      
      // Days to Stockout
      const daysToStockout = dailyVelocity > 0 ? Math.round(p.current_stock / dailyVelocity) : '∞';
      
      // Dead Stock Check
      const isDeadStock = dailyVelocity < 0.2 && p.current_stock > (p.reorder_point * 2 || 20);

      return {
        ...p,
        dailyVelocity,
        yearlyUnits,
        sellingPrice,
        purchaseCost,
        projectedRevenue,
        projectedCost,
        projectedProfit,
        profitMargin,
        daysToStockout,
        isDeadStock,
        trend: p.trend || { status: 'stable', percentage: 0 }
      };
    });

    // 2. ABC ANALYSIS (Based on Profit)
    const totalProjectedProfit = productStats.reduce((acc, p) => acc + p.projectedProfit, 0);
    productStats.sort((a, b) => b.projectedProfit - a.projectedProfit);
    
    let cumulativeProfit = 0;
    productStats = productStats.map(p => {
      cumulativeProfit += p.projectedProfit;
      const cumulativePercentage = (cumulativeProfit / (totalProjectedProfit || 1)) * 100;
      let abc = 'C';
      if (cumulativePercentage <= 70) abc = 'A';
      else if (cumulativePercentage <= 90) abc = 'B';
      
      return { ...p, abcCategory: abc };
    });

    // 3. Aggregates
    const totalProjectedRevenue = productStats.reduce((acc, p) => acc + p.projectedRevenue, 0);
    const totalProjectedCost = productStats.reduce((acc, p) => acc + p.projectedCost, 0);
    const deadStockValue = productStats.filter(p => p.isDeadStock).reduce((acc, p) => acc + (p.purchaseCost * p.current_stock), 0);

    const abcDistribution = {
      A: productStats.filter(p => p.abcCategory === 'A').length,
      B: productStats.filter(p => p.abcCategory === 'B').length,
      C: productStats.filter(p => p.abcCategory === 'C').length
    };

    return {
      productStats,
      totalProjectedRevenue,
      totalProjectedCost,
      totalProjectedProfit,
      deadStockValue,
      abcDistribution,
      deadStockCount: productStats.filter(p => p.isDeadStock).length
    };
  }, [products]);

  if (productsLoading) return <Loader />;

  const formatCurrency = (val) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val || 0);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
       <nav className="bg-white border-b border-slate-200 sticky top-0 z-50 px-6 py-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate('/dashboard')} className="p-2 hover:bg-slate-100 rounded-lg transition-colors group">
            <ArrowLeft className="w-5 h-5 text-slate-500 group-hover:text-indigo-600" />
          </button>
          <div className="flex items-center gap-2">
            <div className="bg-indigo-600 p-1.5 rounded-lg shadow-lg shadow-indigo-100">
              <Activity className="text-white w-5 h-5" />
            </div>
            <span className="text-lg font-black text-slate-800 tracking-tight uppercase italic">Advanced Intelligence Hub</span>
          </div>
        </div>
        <div className="flex gap-2">
           <span className="text-[10px] font-black bg-indigo-50 text-indigo-600 px-3 py-1 rounded-full uppercase tracking-widest border border-indigo-100">Decision Support Layer</span>
           <span className="text-[10px] font-black bg-emerald-50 text-emerald-600 px-3 py-1 rounded-full uppercase tracking-widest border border-emerald-100 italic">Predictive Mode: ON</span>
        </div>
      </nav>

      <main className="max-w-[1600px] mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        
        {/* TOP LEVEL METRICS (Intelligence Overlay) */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
           <KPIBox title="Strategic Profit" value={formatCurrency(stats?.totalProjectedProfit)} sub="Yearly Projected Net" icon={<Wallet className="text-emerald-500" />} />
           <KPIBox title="ABC Intensity" value={`${stats?.abcDistribution.A} (A)`} sub="Critical Profit Drivers" icon={<Target className="text-indigo-600" />} />
           <KPIBox title="Reorder Efficiency" value={`${efficiency?.reorderEfficiency}%`} sub="Stockout Avoiding Engine" icon={<Zap className="text-amber-500" />} />
           <KPIBox title="Locked Capital" value={formatCurrency(stats?.deadStockValue)} sub={`${stats?.deadStockCount} Dead SKU(s) Detected`} icon={<Archive className="text-rose-500" />} color="text-rose-600" />
        </div>

        {/* ABC ANALYSIS AND TRENDS SECTION */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
           <div className="lg:col-span-1 bg-white rounded-3xl shadow-sm border border-slate-200 p-8 flex flex-col">
              <h3 className="text-lg font-black text-slate-800 mb-6 flex items-center gap-2 italic uppercase">
                <PieChartIcon className="w-5 h-5 text-indigo-600" /> ABC Asset Distribution
              </h3>
              <div className="flex-1 min-h-[250px] relative">
                 <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                       <Pie 
                         data={[
                           { name: 'Category A', value: stats?.abcDistribution.A },
                           { name: 'Category B', value: stats?.abcDistribution.B },
                           { name: 'Category C', value: stats?.abcDistribution.C }
                         ]} 
                         innerRadius={60} 
                         outerRadius={80} 
                         paddingAngle={5} 
                         dataKey="value"
                       >
                          {COLORS.map((color, i) => <Cell key={i} fill={color} />)}
                       </Pie>
                       <Tooltip />
                    </PieChart>
                 </ResponsiveContainer>
                 <div className="absolute inset-x-0 bottom-0 flex justify-center gap-4 text-[10px] font-black uppercase text-slate-400">
                    <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-indigo-500" /> A: Primary</div>
                    <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-emerald-500" /> B: Secondary</div>
                    <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-amber-500" /> C: Minor</div>
                 </div>
              </div>
              <div className="mt-6 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                 <p className="text-[11px] text-slate-500 font-bold leading-relaxed italic">
                   "Category A products drive the majority of your projected <b>{formatCurrency(stats?.totalProjectedProfit)}</b> profit. Focus reorder priority here."
                 </p>
              </div>
           </div>

           <div className="lg:col-span-2 bg-white rounded-3xl shadow-sm border border-slate-200 p-8">
              <h3 className="text-lg font-black text-slate-800 mb-6 flex items-center gap-2 italic uppercase">
                <BarChart3 className="w-5 h-5 text-indigo-600" /> Net Profit Forecast Matrix
              </h3>
              <div className="h-[300px]">
                 <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stats?.productStats.slice(0, 10)}>
                       <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                       <XAxis dataKey="name" tick={{ fontSize: 9, fontWeight: 800, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                       <YAxis hide />
                       <Tooltip cursor={{ fill: '#f8fafc' }} formatter={(val) => formatCurrency(val)} />
                       <Bar dataKey="projectedProfit" fill="#6366f1" radius={[10, 10, 0, 0]}>
                          {stats?.productStats.slice(0, 10).map((entry, index) => (
                             <Cell key={index} fill={entry.abcCategory === 'A' ? '#6366f1' : '#10b981'} />
                          ))}
                       </Bar>
                    </BarChart>
                 </ResponsiveContainer>
              </div>
           </div>
        </div>

        {/* INSIGHT FEED */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
           <InsightCard 
              title="Demand Waveform" 
              desc={`Increasing demand detected for ${stats?.productStats.filter(p => p.trend.status === 'increasing').length} SKU(s). Recommendation: Increase reorder frequency.`} 
              icon={<TrendingUp className="text-indigo-600" />} 
              type="info"
           />
           <InsightCard 
              title="Operational Guardrail" 
              desc={`System efficiency is at ${efficiency?.reorderEfficiency}%. ${efficiency?.preventedStockouts} stockouts prevented via autonomous replenishment in this cycle.`} 
              icon={<ShieldAlert className="text-emerald-600" />} 
              type="success"
           />
           <InsightCard 
              title="Idle Stock Threat" 
              desc={`${stats?.deadStockCount} products flagged as slow-moving. Approx ${formatCurrency(stats?.deadStockValue)} of capital is currently unproductive.`} 
              icon={<Archive className="text-rose-600" />} 
              type="alert"
           />
        </div>

        {/* COMPREHENSIVE DECISION TABLE */}
        <div className="bg-white rounded-[32px] shadow-sm border border-slate-200 overflow-hidden">
           <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/30">
              <h3 className="text-lg font-black text-slate-800 uppercase tracking-tight italic flex items-center gap-2 font-serif">
                 <Scale className="w-5 h-5 text-indigo-600" /> Asset Priority Ledger
              </h3>
              <div className="flex gap-2 text-[10px] font-black">
                 <span className="flex items-center gap-1 text-rose-600"><AlertTriangle className="w-3 h-3" /> Critical Risk</span>
                 <span className="flex items-center gap-1 text-emerald-600"><TrendingUp className="w-3 h-3" /> Growing Demand</span>
              </div>
           </div>
           <div className="overflow-x-auto">
              <table className="w-full text-left">
                 <thead>
                    <tr className="bg-slate-50/80">
                       <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Asset Category</th>
                       <th className="px-4 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Trend / Velocity</th>
                       <th className="px-4 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">ABC Class</th>
                       <th className="px-4 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Proj. Profit</th>
                       <th className="px-4 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Days to Stockout</th>
                       <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Status Flag</th>
                    </tr>
                 </thead>
                 <tbody className="divide-y divide-slate-100 italic font-medium">
                    {stats?.productStats.map((p) => (
                       <tr key={p.sku} className="group hover:bg-slate-50/60 transition-colors">
                          <td className="px-8 py-5">
                             <div className="flex items-center gap-3">
                                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-black ${p.abcCategory === 'A' ? 'bg-indigo-600 text-white' : p.abcCategory === 'B' ? 'bg-emerald-500 text-white' : 'bg-slate-200 text-slate-500'}`}>
                                   {p.abcCategory}
                                </div>
                                <div>
                                   <div className="font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">{p.name}</div>
                                   <div className="text-[9px] text-slate-400 font-bold uppercase tracking-widest font-mono">{p.sku}</div>
                                </div>
                             </div>
                          </td>
                          <td className="px-4 py-5 text-center">
                             <div className="flex flex-col items-center">
                                <div className={`flex items-center gap-1 text-[10px] font-black uppercase ${p.trend.status === 'increasing' ? 'text-emerald-600' : p.trend.status === 'decreasing' ? 'text-rose-500' : 'text-slate-400'}`}>
                                   {p.trend.status === 'increasing' ? <TrendingUp className="w-3 h-3" /> : p.trend.status === 'decreasing' ? <TrendingDown className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                                   {p.trend.status} ({Math.abs(p.trend.percentage)}%)
                                </div>
                                <div className="text-[9px] text-slate-400 font-bold mt-1 uppercase">Velocity: {p.dailyVelocity.toFixed(2)}/d</div>
                             </div>
                          </td>
                          <td className="px-4 py-5 text-center">
                             <span className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase ${p.abcCategory === 'A' ? 'bg-indigo-50 text-indigo-700' : 'bg-slate-100 text-slate-600'}`}>
                                CLASS {p.abcCategory}
                             </span>
                          </td>
                          <td className="px-4 py-5 text-right font-black text-slate-900">{formatCurrency(p.projectedProfit)}</td>
                          <td className="px-4 py-5 text-center">
                             <div className={`text-sm font-black ${p.daysToStockout < 5 ? 'text-rose-600 animate-pulse' : 'text-slate-700'}`}>
                                {p.daysToStockout} Days
                             </div>
                          </td>
                          <td className="px-8 py-5 text-right">
                             {p.isDeadStock ? (
                                <span className="flex items-center justify-end gap-1 text-[10px] font-bold text-rose-500 bg-rose-50 px-2 py-1 rounded-md border border-rose-100">
                                   <ShieldAlert className="w-3 h-3" /> DEAD STOCK
                                </span>
                             ) : p.daysToStockout < 7 ? (
                                <span className="flex items-center justify-end gap-1 text-[10px] font-bold text-amber-500 bg-amber-50 px-2 py-1 rounded-md border border-amber-100 uppercase">
                                   <Clock className="w-3 h-3" /> Imminent Stockout
                                </span>
                             ) : (
                                <span className="flex items-center justify-end gap-1 text-[10px] font-bold text-emerald-500 bg-emerald-50 px-2 py-1 rounded-md border border-emerald-100 italic uppercase">
                                   Healthy Supply
                                </span>
                             )}
                          </td>
                       </tr>
                    ))}
                 </tbody>
              </table>
           </div>
        </div>

      </main>
    </div>
  );
}

function KPIBox({ title, value, sub, icon, color = "text-slate-800" }) {
   return (
      <div className="bg-white p-6 rounded-[28px] border border-slate-200 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow group">
         <div className="flex justify-between items-start mb-4">
            <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest w-2/3 leading-tight">{title}</h4>
            <div className="p-2 bg-slate-50 rounded-xl group-hover:scale-110 transition-transform">{icon}</div>
         </div>
         <div>
            <div className={`text-2xl font-black tracking-tight ${color}`}>{value}</div>
            <div className="text-[9px] font-bold text-slate-400 mt-1 uppercase tracking-tight">{sub}</div>
         </div>
      </div>
   );
}

function InsightCard({ title, desc, icon, type }) {
  const bgColor = type === 'alert' ? 'bg-rose-50' : type === 'success' ? 'bg-emerald-50' : 'bg-indigo-50';
  const borderColor = type === 'alert' ? 'border-rose-100' : type === 'success' ? 'border-emerald-100' : 'border-indigo-100';
  
  return (
    <div className={`p-6 rounded-3xl border ${bgColor} ${borderColor} flex gap-4 transition-all hover:scale-[1.02] shadow-sm`}>
      <div className="p-3 bg-white rounded-2xl shadow-sm h-fit">{icon}</div>
      <div>
        <h4 className="text-sm font-black text-slate-800 uppercase tracking-tight mb-1">{title}</h4>
        <p className="text-[11px] text-slate-600 font-semibold leading-relaxed line-clamp-2 italic">{desc}</p>
      </div>
    </div>
  );
}
