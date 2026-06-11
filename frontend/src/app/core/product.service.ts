import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map } from 'rxjs';
import { API_URL } from './api-url.token';
import { Product, ProductPage, ProductQuery } from './models';

export type ProductPayload = Pick<Product, 'name' | 'description' | 'category' | 'price' | 'quantity' | 'imageUrls'>;

@Injectable({ providedIn: 'root' })
export class ProductService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = inject(API_URL);

  search(query: ProductQuery = {}) { return this.http.get<ProductPage>(`${this.apiUrl}/products`, { params: this.params(query) }); }
  list(query: ProductQuery = {}) { return this.search(query).pipe(map(page => page.content)); }
  get(id: string) { return this.http.get<Product>(`${this.apiUrl}/products/${id}`); }
  create(payload: ProductPayload) { return this.http.post<Product>(`${this.apiUrl}/products`, payload); }
  update(id: string, payload: ProductPayload) { return this.http.put<Product>(`${this.apiUrl}/products/${id}`, payload); }
  delete(id: string) { return this.http.delete<void>(`${this.apiUrl}/products/${id}`); }

  private params(query: ProductQuery) {
    let params = new HttpParams();
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') params = params.set(key, String(value));
    });
    return params;
  }
}
