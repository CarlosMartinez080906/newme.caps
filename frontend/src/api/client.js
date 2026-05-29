import axios from 'axios';
import { useAppStore } from '../store/useStore';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

export const api = axios.create({ baseURL: API });

api.interceptors.request.use((config) => {
  const token = useAppStore.getState().token;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const fmtPrice = (amount, currency) => {
  const symbol = currency === 'MXN' ? '$' : 'US$';
  return `${symbol}${Number(amount).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })} ${currency}`;
};

export const priceFor = (product, currency) =>
  currency === 'MXN' ? product.precio_base_mxn : product.precio_base_usd;
