import { Trend, Counter, Rate } from 'k6/metrics';

// Métricas customizadas
export const loginDuration = new Trend('login_duration', true);
export const searchDuration = new Trend('search_duration', true);
export const checkoutDuration = new Trend('checkout_duration', true);
export const usersRegistered = new Counter('users_registered');
export const ordersCreated = new Counter('orders_created');
export const serverErrorRate = new Rate('server_error_rate');
