import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_URL } from './api-url.token';
import { Cart, Order, OrderStatus, SellerAnalytics, UserAnalytics } from './models';

export interface OrderQuery { q?: string; status?: OrderStatus | ''; date?: string; }

@Injectable({ providedIn: 'root' })
export class OrderService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = inject(API_URL);

  checkout(address: string) { return this.http.post<Order>(`${this.apiUrl}/orders/checkout`, { address }); }
  list(query: OrderQuery = {}) { return this.http.get<Order[]>(`${this.apiUrl}/orders`, { params: this.params(query) }); }
  sellerList(query: OrderQuery = {}) { return this.http.get<Order[]>(`${this.apiUrl}/orders/seller`, { params: this.params(query) }); }
  get(id: string) { return this.http.get<Order>(`${this.apiUrl}/orders/${id}`); }
  cancel(id: string) { return this.http.post<Order>(`${this.apiUrl}/orders/${id}/cancel`, {}); }
  redo(id: string) { return this.http.post<Cart>(`${this.apiUrl}/orders/${id}/redo`, {}); }
  userAnalytics() { return this.http.get<UserAnalytics>(`${this.apiUrl}/orders/analytics/me`); }
  sellerAnalytics() { return this.http.get<SellerAnalytics>(`${this.apiUrl}/orders/analytics/seller`); }

  private params(query: OrderQuery) {
    let params = new HttpParams();
    Object.entries(query).forEach(([key, value]) => { if (value) params = params.set(key, String(value)); });
    return params;
  }
}
