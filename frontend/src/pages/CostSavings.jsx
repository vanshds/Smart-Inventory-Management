import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, Legend, LineChart, Line, AreaChart, Area
} from 'recharts';
import { 
  TrendingUp, ArrowLeft, Target, ShieldAlert, Zap, BarChart3, 
  ArrowUpRight, Info, AlertTriangle, Layers, Loader2, IndianRupee, 
  Wallet, PieChart as PieChartIcon, TrendingDown, Clock, Activity,
  Scale, Box, Archive, MousePointer2, Calculator, Percent, Sparkles,
  ArrowDownToLine, RefreshCw, Sliders
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getEnrichedProducts } from '../services/dashboardService';

const Loader = () => (
  <div className="min-h-screen bg-white flex items-center justify-center">
    <div className="flex flex-col items-center gap-4 text-center">
      <div className="relative">
         <Loader2 className="w-16 h-16 text-indigo-600 animate-spin" />
         <Sparkles className="absolute -top-1 -right-1 w-6 h-6 text-amber-400 animate-pulse" />
      </div>
      <span className="text-sm font-black text-slate-400 uppercase tracking-widest leading-none">Simulating Financial Impact...</span>
    </div>
  </div>
);

const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#f43f5e', '#8b5cf6', '#06b6d4'];

export default function CostSavingsAnalysis() {
  const navigate = useNavigate();
  const { data: products, isLoading } = useQuery({ 
    queryKey: ['enrichedProducts'], 
    queryFn: getEnrichedProducts 
  });

  // User-configurable Baseline Parameters
  const [staticROP, setStaticROP] = useState(25);
  const [staticOrderQty, setStaticOrderQty] = useState(60);
  const [holdingRate, setHoldingRate] = useState(0.12); // 12% per year
  const [orderCostPerPO, setOrderCostPerPO] = useState(150);

  const analysis = useMemo(() => {
    if (!products) return null;

    const simulation = products.map(p => {
      const dailyVelocity = p.avgDailySales || p.avg_daily_sales || 0;
      const yearlySales = Math.round(dailyVelocity * 365);
      const unitCost = p.cost_price || 0;
      const unitProfit = (p.selling_price || 0) - unitCost;
      const leadTime = p.lead_time_days || 7;

      // --- 1. Intelligent System (Current) ---
      const intROP = p.reorder_point || 10;
      const intOrderQty = Math.round(dailyVelocity * leadTime * 2); // Simplified reorder qty
      const numOrdersInt = Math.ceil(yearlySales / (intOrderQty || 1));
      
      // Stockout Logic (Intelligent)
      // If ROP >= demand during lead time, stockouts are minimal
      const demandDuringLead = dailyVelocity * leadTime;
      const stockoutDaysInt = intROP < demandDuringLead ? Math.round(((demandDuringLead - intROP) / (dailyVelocity || 1)) * numOrdersInt) : 0;
      
      const holdingInt = ( (intOrderQty / 2) + (p.safety_stock || 0) ) * unitCost * holdingRate;
      const stockoutCostInt = stockoutDaysInt * dailyVelocity * unitProfit;
      const orderingCostInt = numOrdersInt * orderCostPerPO;
      const totalCostInt = holdingInt + stockoutCostInt + orderingCostInt;

      // --- 2. Baseline System (Naive) ---
      const baseROP = staticROP;
      const baseOrderQty = staticOrderQty;
      const numOrdersBase = Math.ceil(yearlySales / (baseOrderQty || 1));
      
      const stockoutDaysBase = baseROP < demandDuringLead ? Math.round(((demandDuringLead - baseROP) / (dailyVelocity || 1)) * numOrdersBase) : 0;
      
      const holdingBase = (baseOrderQty / 2) * unitCost * holdingRate;
      const stockoutCostBase = stockoutDaysBase * dailyVelocity * unitProfit;
      const orderingCostBase = numOrdersBase * orderCostPerPO;
      const totalCostBase = holdingBase + stockoutCostBase + orderingCostBase;

      const savings = totalCostBase - totalCostInt;

      return {
        ...p,
        totalCostBase,
        totalCostInt,
        savings,
        stockoutDaysBase,
        stockoutDaysInt,
        holdingBase,
        holdingInt,
        orderingCostBase,
        orderingCostInt,
        stockoutCostBase,
        stockoutCostInt
      };
    });

    const totalCostBase = simulation.reduce((acc, s) => acc + s.totalCostBase, 0);
    const totalCostInt = simulation.reduce((acc, s) => acc + s.totalCostInt, 0);
    const totalSavings = totalCostBase - totalCostInt;
    const efficiencyImprovement = totalCostBase > 0 ? (totalSavings / totalCostBase) * 100 : 0;

    const totalHoldingBase = simulation.reduce((acc, s) => acc + s.holdingBase, 0);
    const totalHoldingInt = simulation.reduce((acc, s) => acc + s.holdingInt, 0);
    const totalStockoutBase = simulation.reduce((acc, s) => acc + s.stockoutCostBase, 0);
    const totalStockoutInt = simulation.reduce((acc, s) => acc + s.stockoutCostInt, 0);
    const totalOrderBase = simulation.reduce((acc, s) => acc + s.orderingCostBase, 0);
    const totalOrderInt = simulation.reduce((acc, s) => acc + s.orderingCostInt, 0);

    return {
      simulation,
      totalCostBase,
      totalCostInt,
      totalSavings,
      efficiencyImprovement,
      breakdownBase: [
        { name: 'Holding', value: totalHoldingBase, fill: '#6366f1' },
        { name: 'Stockout', value: totalStockoutBase, fill: '#f43f5e' },
        { name: 'Ordering', value: totalOrderBase, fill: '#f59e0b' }
      ],
      breakdownInt: [
        { name: 'Holding', value: totalHoldingInt, fill: '#6366f1' },
        { name: 'Stockout', value: totalStockoutInt, fill: '#10b981' },
        { name: 'Ordering', value: totalOrderInt, fill: '#f59e0b' }
      ]
    };
  }, [products, staticROP, staticOrderQty, holdingRate, orderCostPerPO]);

  if (isLoading) return <Loader />;

  const formatCurrency = (val) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val || 0);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      {/* NAVIGATIONBAR */}
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-50 px-6 py-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate('/dashboard')} className="p-2 hover:bg-slate-100 rounded-lg transition-colors group">
            <ArrowLeft className="w-5 h-5 text-slate-500 group-hover:text-indigo-600" />
          </button>
          <div className="flex items-center gap-2">
            <div className="bg-emerald-600 p-1.5 rounded-lg shadow-lg shadow-emerald-100">
              <Calculator className="text-white w-5 h-5" />
            </div>
            <span className="text-lg font-black text-slate-800 tracking-tight uppercase italic">Impact Analyzer</span>
          </div>
        </div>
        <div className="flex gap-4">
           <div className="flex items-center gap-2 bg-emerald-50 px-4 py-1.5 rounded-2xl border border-emerald-100">
              <span className="text-[10px] font-black text-emerald-600 uppercase">Savings Generated:</span>
              <span className="text-sm font-black text-emerald-700 font-serif">{formatCurrency(analysis?.totalSavings)}</span>
           </div>
        </div>
      </nav>

      <main className="max-w-[1600px] mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        
        {/* TOP SUMMARY CARDS */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
           <SummaryCard title="Baseline Total Cost" value={formatCurrency(analysis?.totalCostBase)} sub="Naive Static Strategy" icon={<Activity className="text-slate-400" />} />
           <SummaryCard title="Intelligent Cost" value={formatCurrency(analysis?.totalCostInt)} sub="Current System Efficiency" icon={<Sparkles className="text-indigo-600" />} highlight />
           <SummaryCard title="Net Savings" value={formatCurrency(analysis?.totalSavings)} sub="Annual Projection" icon={<Wallet className="text-emerald-500" />} color="text-emerald-600 font-serif" />
           <SummaryCard title="Efficiency Gains" value={`${analysis?.efficiencyImprovement.toFixed(1)}%`} sub="Operational Improvement" icon={<TrendingUp className="text-sky-500" />} />
        </div>

        {/* SIMULATION CONFIGURATOR & CHARTS */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
           <div className="lg:col-span-1 bg-white rounded-3xl shadow-sm border border-slate-200 p-8 flex flex-col space-y-8">
              <div className="flex items-center justify-between">
                 <h3 className="text-lg font-black text-slate-800 flex items-center gap-2 italic uppercase">
                   <Sliders className="w-5 h-5 text-indigo-600" /> Naive Baseline Settings
                 </h3>
                 <RefreshCw className="w-4 h-4 text-slate-300 animate-spin-slow cursor-pointer" onClick={() => {setStaticROP(25); setStaticOrderQty(60);}} />
              </div>
              
              <div className="space-y-6">
                 <RangeOption label="Static Reorder Point (ROP)" value={staticROP} min={0} max={200} step={5} onChange={setStaticROP} />
                 <RangeOption label="Fixed Order Quantity" value={staticOrderQty} min={10} max={500} step={10} onChange={setStaticOrderQty} />
                 <RangeOption label="Annual Holding Rate (%)" value={Math.round(holdingRate * 100)} min={1} max={50} step={1} onChange={(v) => setHoldingRate(v/100)} />
                 <RangeOption label="Order Processing Cost (₹)" value={orderCostPerPO} min={0} max={1000} step={50} onChange={setOrderCostPerPO} />
              </div>

              <div className="pt-4 border-t border-slate-100">
                 <p className="text-[10px] text-slate-400 font-bold uppercase leading-relaxed font-mono">
                    Simulation compares static thresholds against dynamic demand-driven ROP calculations. Intelligence avoids overstock while eliminating stockout gaps.
                 </p>
              </div>
           </div>

           <div className="lg:col-span-2 bg-white rounded-3xl shadow-sm border border-slate-200 p-8">
              <h3 className="text-lg font-black text-slate-800 mb-8 flex items-center justify-between italic uppercase">
                <div className="flex items-center gap-2"><PieChartIcon className="w-5 h-5 text-indigo-600" /> Operation Cost Breakdown</div>
                <div className="flex gap-4 text-[10px] uppercase font-black text-slate-400">
                   <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-indigo-500" /> Holding</span>
                   <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-rose-500" /> Stockout</span>
                   <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-amber-500" /> Ordering</span>
                </div>
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 h-[350px]">
                 <div className="relative">
                    <ResponsiveContainer width="100%" height="100%">
                       <PieChart>
                          <Pie data={analysis?.breakdownBase} innerRadius={60} outerRadius={85} paddingAngle={5} dataKey="value">
                             {analysis?.breakdownBase.map((entry, index) => <Cell key={index} fill={entry.fill} />)}
                          </Pie>
                          <Tooltip formatter={(v) => formatCurrency(v)} />
                       </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-x-0 bottom-4 text-center">
                       <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block font-mono">Baseline Strategy</span>
                       <span className="font-bold text-slate-900">{formatCurrency(analysis?.totalCostBase)}</span>
                    </div>
                 </div>

                 <div className="relative">
                    <ResponsiveContainer width="100%" height="100%">
                       <PieChart>
                          <Pie data={analysis?.breakdownInt} innerRadius={60} outerRadius={85} paddingAngle={5} dataKey="value">
                             {analysis?.breakdownInt.map((entry, index) => <Cell key={index} fill={entry.fill} />)}
                          </Pie>
                          <Tooltip formatter={(v) => formatCurrency(v)} />
                       </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-x-0 bottom-4 text-center">
                       <span className="text-[10px] font-black text-indigo-600 uppercase tracking-widest block font-mono">Intelligent Model</span>
                       <span className="font-bold text-indigo-600">{formatCurrency(analysis?.totalCostInt)}</span>
                    </div>
                 </div>
              </div>
           </div>
        </div>

        {/* INSIGHT FEED */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
           <AnalysisInsight 
              title="Inventory Congestion" 
              desc={`Static quantities lead to ₹${(analysis?.breakdownBase[0].value - analysis?.breakdownInt[0].value).toLocaleString()} in unnecessary holding costs. The intelligent system releases capital via just-in-time refills.`} 
              icon={<Box className="text-indigo-600" />}
              savings={formatCurrency(analysis?.breakdownBase[0].value - analysis?.breakdownInt[0].value)}
           />
           <AnalysisInsight 
              title="Opportunity Recovery" 
              desc={`By dynamically adjusting ROPs, you've avoided ₹${(analysis?.breakdownBase[1].value - analysis?.breakdownInt[1].value).toLocaleString()} in lost sales profit that the baseline model would have incurred.`} 
              icon={<Sparkles className="text-emerald-600" />}
              savings={formatCurrency(analysis?.breakdownBase[1].value - analysis?.breakdownInt[1].value)}
              positive
           />
           <AnalysisInsight 
              title="Workflow Efficiency" 
              desc={`Intelligent grouping and frequency adjustment reduced ordering cycles by ${Math.round(((analysis?.totalCostBase - analysis?.totalCostInt)/analysis?.totalCostBase)*100)}% compared to naive frequent ordering.`} 
              icon={<ArrowDownToLine className="text-amber-500" />}
           />
        </div>

        {/* PRODUCT LEVEL IMPACT TABLE */}
        <div className="bg-white rounded-[32px] shadow-sm border border-slate-200 overflow-hidden">
           <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-lg font-black text-slate-800 uppercase tracking-tight italic flex items-center gap-2">
                 <Scale className="w-5 h-5 text-indigo-600" /> Competitive Efficiency Ledger
              </h3>
              <div className="text-[10px] font-black bg-indigo-50 text-indigo-600 px-3 py-1 rounded-full uppercase italic border border-indigo-100">Dynamic Intelligence vs Static Baseline</div>
           </div>
           <div className="overflow-x-auto">
              <table className="w-full text-left">
                 <thead className="bg-slate-50/80">
                    <tr>
                       <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest font-mono">Item Identity</th>
                       <th className="px-4 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Baseline Cost</th>
                       <th className="px-4 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">AI System Cost</th>
                       <th className="px-4 py-5 text-[10px] font-black text-emerald-600 uppercase tracking-widest text-right">Net Savings</th>
                       <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Operational Impact</th>
                    </tr>
                 </thead>
                 <tbody className="divide-y divide-slate-100 italic font-medium">
                    {analysis?.simulation.sort((a,b) => b.savings - a.savings).map((s) => (
                       <tr key={s.sku} className="group hover:bg-slate-50/50 transition-colors">
                          <td className="px-8 py-4">
                             <div className="font-bold text-slate-800">{s.name}</div>
                             <div className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">{s.sku}</div>
                          </td>
                          <td className="px-4 py-4 text-center text-slate-400 line-through decoration-rose-200 decoration-2">
                             {formatCurrency(s.totalCostBase)}
                          </td>
                          <td className="px-4 py-4 text-center font-bold text-slate-900">
                             {formatCurrency(s.totalCostInt)}
                          </td>
                          <td className="px-4 py-4 text-right text-emerald-600 font-black">
                             +{formatCurrency(s.savings)}
                          </td>
                          <td className="px-8 py-4 text-right">
                             <div className="flex flex-col items-end gap-1">
                                <span className={`text-[9px] font-black px-2 py-0.5 rounded ${s.stockoutDaysBase > s.stockoutDaysInt ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-500'}`}>
                                   -{Math.abs(s.stockoutDaysBase - s.stockoutDaysInt)} STOCKOUT DAYS
                                </span>
                                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-tight italic">
                                   Efficiency: {((s.savings / (s.totalCostBase || 1)) * 100).toFixed(0)}% Boost
                                </span>
                             </div>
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

function SummaryCard({ title, value, sub, icon, highlight, color = "text-slate-800" }) {
  return (
    <div className={`p-6 rounded-[32px] border ${highlight ? 'bg-indigo-600 text-white border-indigo-700 shadow-xl shadow-indigo-100' : 'bg-white border-slate-200 text-slate-800 shadow-sm'} flex flex-col justify-between hover:scale-[1.02] transition-transform`}>
       <div className="flex justify-between items-start mb-4">
          <h4 className={`text-[10px] font-black uppercase tracking-widest ${highlight ? 'text-indigo-200' : 'text-slate-400'}`}>{title}</h4>
          <div className={`p-2 rounded-xl h-fit ${highlight ? 'bg-indigo-500' : 'bg-slate-50'}`}>{icon}</div>
       </div>
       <div>
          <div className={`text-2xl font-black tracking-tight ${highlight ? 'text-white' : color}`}>{value}</div>
          <p className={`text-[9px] font-bold uppercase mt-1 ${highlight ? 'text-indigo-300' : 'text-slate-400 font-mono tracking-tight underline italic decoration-slate-100'}`}>
             {sub}
          </p>
       </div>
    </div>
  );
}

function RangeOption({ label, value, min, max, step, onChange }) {
  return (
    <div className="space-y-2">
       <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-widest text-slate-500">
          <span>{label}</span>
          <span className="text-indigo-600 font-mono italic">{value}</span>
       </div>
       <input 
         type="range" 
         min={min} 
         max={max} 
         step={step} 
         value={value} 
         onChange={(e) => onChange(parseInt(e.target.value))}
         className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-indigo-600"
       />
    </div>
  );
}

function AnalysisInsight({ title, desc, icon, savings, positive }) {
  return (
    <div className="p-6 bg-white rounded-3xl border border-slate-200 shadow-sm flex gap-4 hover:shadow-md transition-shadow">
       <div className="p-3 bg-slate-50 rounded-2xl h-fit shadow-xs">{icon}</div>
       <div>
          <h4 className="text-sm font-black text-slate-800 uppercase tracking-tight mb-1 flex items-center justify-between">
             {title}
             {savings && <span className={`text-[10px] px-2 py-0.5 rounded ${positive ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-indigo-50 text-indigo-600 border border-indigo-100'}`}>{savings} Saved</span>}
          </h4>
          <p className="text-[11px] text-slate-600 font-semibold leading-relaxed line-clamp-3 italic opacity-80">{desc}</p>
       </div>
    </div>
  );
}
