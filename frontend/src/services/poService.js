import api from './api';

/**
 * Purchase Order Service
 * Centralized API layer for all PO-related operations.
 */

export const fetchPurchaseOrders = async () => {
  const { data } = await api.get('/po');
  return data.data;
};

export const fetchPurchaseOrderById = async (id) => {
  const { data } = await api.get(`/po/${id}`);
  return data.data;
};

export const createPurchaseOrder = async (poData) => {
  const { data } = await api.post('/po', poData);
  return data;
};

export const updatePurchaseOrderStatus = async ({ id, status }) => {
  const { data } = await api.put(`/po/${id}`, { status });
  return data;
};

export const fetchActivePurchaseOrders = async () => {
  const { data } = await api.get('/po/active');
  return data.data;
};

export const receivePurchaseOrder = async ({ poId, receivedQty }) => {
  const { data } = await api.post('/po/receive', { poId, receivedQty });
  return data;
};

// Phase 3: Autonomous Procurement Engine Triggers
export const triggerAutoReorder = async () => {
  const { data } = await api.post('/po/auto-generate');
  return data;
};

// Phase 2: Demand Intelligence Calibration
export const triggerROPCalibration = async () => {
  const { data } = await api.get('/intelligence/run-rop');
  return data;
};
