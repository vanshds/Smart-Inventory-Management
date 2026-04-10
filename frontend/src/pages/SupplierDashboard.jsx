import { useQuery } from '@tanstack/react-query';
import { 
  Users, Star, TrendingUp, AlertCircle, Loader2, ArrowLeft, 
  MapPin, Phone, Mail, Award, Clock, ShieldCheck
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

const fetchSuppliers = async () => {
  const { data } = await api.get('/suppliers');
  return data.data;
};

export default function SupplierDashboard() {
  const navigate = useNavigate();
  const { data: suppliers, isLoading } = useQuery({ queryKey: ['suppliers'], queryFn: fetchSuppliers });

  const getScoreColor = (score) => {
    if (score >= 90) return 'text-emerald-600 bg-emerald-50 border-emerald-100';
    if (score >= 75) return 'text-amber-600 bg-amber-50 border-amber-100';
    return 'text-rose-600 bg-rose-50 border-rose-100';
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      <nav className="bg-white/80 backdrop-blur-md border-b border-slate-200 sticky top-0 z-40 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate('/dashboard')} className="p-2 hover:bg-slate-100 rounded-lg transition-colors">
            <ArrowLeft className="w-5 h-5 text-slate-500" />
          </button>
          <div className="flex items-center gap-2">
            <div className="bg-orange-600 p-2 rounded-lg">
              <Users className="text-white w-5 h-5" />
            </div>
            <span className="text-lg font-bold text-slate-800">Supplier Intelligence</span>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">
        <header className="mb-8 flex justify-between items-end">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Partner Performance</h1>
            <p className="text-slate-500 text-sm mt-1">Ranking based on reliability, lead times, and fulfillment accuracy.</p>
          </div>
        </header>

        {isLoading ? (
          <div className="h-64 flex items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-primary-300" />
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {suppliers?.map((s, index) => (
              <div key={s._id} className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden hover:shadow-lg transition-all transform hover:-translate-y-1">
                <div className="p-6">
                  <div className="flex justify-between items-start mb-6">
                    <div className="flex gap-4">
                      <div className="w-14 h-14 bg-slate-100 rounded-2xl flex items-center justify-center font-bold text-2xl text-slate-700">
                        {index + 1}
                      </div>
                      <div>
                        <h3 className="text-xl font-bold text-slate-900">{s.name}</h3>
                        <p className="text-sm text-slate-400 font-medium">#{s.code}</p>
                      </div>
                    </div>
                    <div className={`px-4 py-2 rounded-xl border flex flex-col items-center ${getScoreColor(s.performance?.score || 0)}`}>
                      <span className="text-2xl font-black">{(s.performance?.score || 0)}</span>
                      <span className="text-[10px] font-bold uppercase tracking-widest">Score</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 mb-8">
                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                      <div className="flex items-center gap-2 text-slate-400 text-xs font-bold uppercase mb-1">
                        <Clock className="w-3 h-3" /> Lead Time
                      </div>
                      <div className="text-xl font-bold text-slate-800">{s.lead_time_days} Days</div>
                    </div>
                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                      <div className="flex items-center gap-2 text-slate-400 text-xs font-bold uppercase mb-1">
                        <Award className="w-3 h-3" /> Reliability
                      </div>
                      <div className="text-xl font-bold text-slate-800">{(s.performance?.on_time_rate * 100).toFixed(0)}% OTD</div>
                    </div>
                  </div>

                  <div className="space-y-3 pt-6 border-t border-slate-100">
                    <div className="flex items-center gap-3 text-sm text-slate-600">
                      <Mail className="w-4 h-4 text-slate-400" /> {s.contact?.email}
                    </div>
                    <div className="flex items-center gap-3 text-sm text-slate-600">
                      <Phone className="w-4 h-4 text-slate-400" /> {s.contact?.phone}
                    </div>
                    <div className="flex items-center gap-3 text-sm text-slate-600">
                      <MapPin className="w-4 h-4 text-slate-400" /> {s.address?.city}, {s.address?.state}
                    </div>
                  </div>
                </div>
                <div className="bg-slate-50 px-6 py-4 flex justify-between items-center border-t border-slate-100">
                   <div className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase">
                      <ShieldCheck className="w-4 h-4 text-emerald-500" /> Verified Partner
                   </div>
                   <button className="text-sm font-bold text-primary-600 hover:text-primary-700 transition-colors">
                      View Contract
                   </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
