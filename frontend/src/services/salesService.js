import api from './api';

export const getSalesHistory = async () => {
  const { data } = await api.get('/sales');
  return data.data;
};

export const recordSale = async (payload) => {
  const { data } = await api.post('/sales', payload);
  return data.data;
};

export const getProductAnalytics = async (sku) => {
  const { data } = await api.get(`/sales/analytics/${sku}`);
  return data.data;
};
