import { Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import useAuthStore from './store/authStore';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import PurchaseOrders from './pages/PurchaseOrders';
import SupplierDashboard from './pages/SupplierDashboard';
import StockMovement from './pages/StockMovement';
import SalesEntry from './pages/SalesEntry';
import Products from './pages/Products';
import AdvancedAnalytics from './pages/AdvancedAnalytics';
import CostSavingsAnalysis from './pages/CostSavings';



function ProtectedRoute({ children, allowedRoles }) {
  const { isAuthenticated, user } = useAuthStore();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    return <Navigate to="/dashboard" replace />;
  }
  return children;
}

function App() {
  return (
    <>
      <Toaster position="top-right" />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route 
          path="/dashboard" 
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/purchase-orders" 
          element={
            <ProtectedRoute allowedRoles={['admin', 'manager']}>
              <PurchaseOrders />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/suppliers" 
          element={
            <ProtectedRoute allowedRoles={['admin', 'manager']}>
              <SupplierDashboard />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/movements" 
          element={
            <ProtectedRoute allowedRoles={['admin', 'manager']}>
              <StockMovement />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/sales" 
          element={
            <ProtectedRoute>
              <SalesEntry />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/products" 
          element={
            <ProtectedRoute allowedRoles={['admin', 'manager']}>
              <Products />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/analytics" 
          element={
            <ProtectedRoute allowedRoles={['admin', 'manager', 'staff']}>
              <AdvancedAnalytics />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/savings" 
          element={
            <ProtectedRoute allowedRoles={['admin', 'manager', 'staff']}>
              <CostSavingsAnalysis />
            </ProtectedRoute>
          } 
        />

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </>
  );
}

export default App;
