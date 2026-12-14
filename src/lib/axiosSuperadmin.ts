import axios from 'axios';
import { supabase } from './supabaseClient'; 

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8080',
});


api.interceptors.request.use(
  async (config) => {
    // Ambil sesi dari Supabase secara async
    const { data: { session } } = await supabase.auth.getSession();
    
    // Jika ada token, sisipkan ke header Authorization
    if (session?.access_token) {
      config.headers.Authorization = `Bearer ${session.access_token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);


api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('superadmin_token');
      
      if (window.location.pathname !== '/' && !window.location.pathname.includes('/login')) {
        window.location.href = '/'; 
      }
    }
    return Promise.reject(error);
  }
);