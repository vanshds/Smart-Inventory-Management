import api from './api';

export const getDashboardAnalytics = async () => {
  const { data } = await api.get('/analytics/dashboard');
  return data.data;
};

export const getProductAnalytics = async (sku) => {
  const { data } = await api.get(`/analytics/product/${sku}`);
  return data.data;
};

export const getEnrichedProducts = async () => {
  const { data } = await api.get('/analytics/products');
  return data.data;
};

export const getEfficiencyMetrics = async () => {
  const { data } = await api.get('/analytics/efficiency');
  return data.data;
};
