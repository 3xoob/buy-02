import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { SlicePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Order, OrderStatus } from '../../core/models';
import { OrderService } from '../../core/order.service';
import { TokenStorageService } from '../../core/token-storage.service';

@Component({
  standalone: true,
  imports: [FormsModule, RouterLink, SlicePipe],
  template: `
    <div class="hero-panel mb-4"><p class="eyebrow mb-2">Orders</p><h1 class="h2 fw-bold">Track and manage orders</h1><p class="text-muted mb-0">Search by product/order id, status, or date.</p></div>
    <form class="surface rounded-4 p-3 p-lg-4 mb-4" (ngSubmit)="load()"><div class="row g-3 align-items-end"><div class="col-md-4"><label class="form-label">Search</label><input class="form-control" name="q" [(ngModel)]="q"></div><div class="col-md-3"><label class="form-label">Status</label><select class="form-select" name="status" [(ngModel)]="status"><option value="">Any</option><option>PENDING</option><option>CONFIRMED</option><option>SHIPPED</option><option>DELIVERED</option><option>CANCELLED</option></select></div><div class="col-md-3"><label class="form-label">Date</label><input class="form-control" type="date" name="date" [(ngModel)]="date"></div><div class="col-md-2"><button class="btn btn-primary w-100">Search</button></div></div></form>
    @if (storage.role() === 'SELLER') { <button class="btn btn-outline-primary mb-3" type="button" (click)="sellerMode.set(!sellerMode()); load()">{{ sellerMode() ? 'Show my purchases' : 'Show seller orders' }}</button> }
    @if (error()) { <div class="alert alert-danger">{{ error() }}</div> }
    <div class="seller-list">@for (order of orders(); track order.id) { <article class="surface seller-row rounded-4 p-4 d-flex flex-column flex-lg-row gap-3 align-items-lg-center"><div class="flex-grow-1"><h2 class="h5 mb-1">Order {{ order.id }}</h2><p class="text-muted mb-0">{{ order.createdAt | slice:0:10 }} · {{ order.items.length }} items · {{ order.total }} BHD</p></div><span class="badge qty-badge px-3 py-2">{{ order.status }}</span><a class="btn btn-outline-primary" [routerLink]="['/orders', order.id]">Details</a><button class="btn btn-outline-danger" type="button" [disabled]="order.status === 'CANCELLED'" (click)="cancel(order)">Cancel</button><button class="btn btn-outline-primary" type="button" (click)="redo(order)">Redo</button></article> } @empty { <div class="empty-state rounded-4 p-5 text-center">No orders found.</div> }</div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class OrderListComponent {
  private readonly orderService = inject(OrderService);
  readonly storage = inject(TokenStorageService);
  readonly orders = signal<Order[]>([]);
  readonly sellerMode = signal(false);
  readonly error = signal('');
  q = ''; status: OrderStatus | '' = ''; date = '';
  constructor() { this.load(); }
  load() { const request = this.sellerMode() ? this.orderService.sellerList({ q: this.q, status: this.status, date: this.date }) : this.orderService.list({ q: this.q, status: this.status, date: this.date }); request.subscribe({ next: orders => this.orders.set(orders), error: err => this.error.set(err.error?.message ?? 'Unable to load orders.') }); }
  cancel(order: Order) { this.orderService.cancel(order.id).subscribe({ next: () => this.load(), error: err => this.error.set(err.error?.message ?? 'Unable to cancel order.') }); }
  redo(order: Order) { this.orderService.redo(order.id).subscribe({ next: () => this.error.set('Order copied to cart.'), error: err => this.error.set(err.error?.message ?? 'Unable to redo order.') }); }
}
