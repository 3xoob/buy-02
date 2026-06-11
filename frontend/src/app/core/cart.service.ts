import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_URL } from './api-url.token';
import { Cart, Product } from './models';

@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = inject(API_URL);

  get() { return this.http.get<Cart>(`${this.apiUrl}/cart`); }
  add(product: Product, quantity = 1) { return this.http.post<Cart>(`${this.apiUrl}/cart/items`, this.payload(product, quantity)); }
  update(product: Product, quantity: number) { return this.http.put<Cart>(`${this.apiUrl}/cart/items/${product.id}`, this.payload(product, quantity)); }
  remove(productId: string) { return this.http.delete<Cart>(`${this.apiUrl}/cart/items/${productId}`); }
  clear() { return this.http.delete<void>(`${this.apiUrl}/cart`); }

  private payload(product: Product, quantity: number) { return { productId: product.id, quantity }; }
}
