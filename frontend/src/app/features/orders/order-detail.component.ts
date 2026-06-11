import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Order } from '../../core/models';
import { OrderService } from '../../core/order.service';

@Component({
  standalone: true,
  imports: [RouterLink],
  template: `
    <a routerLink="/orders" class="btn btn-link px-0 mb-3">Back to orders</a>
    @if (order(); as item) { <section class="surface rounded-4 p-4 p-lg-5"><p class="eyebrow mb-2">Order details</p><h1 class="h3">{{ item.id }}</h1><p class="text-muted">{{ item.address }} · {{ item.paymentMethod.replaceAll('_', ' ') }}</p><div class="d-flex flex-wrap gap-2 my-4">@for (step of steps; track step) { <span class="badge px-3 py-2" [class.qty-badge]="step === item.status">{{ step }}</span> }</div><div class="seller-list">@for (line of item.items; track line.productId) { <div class="d-flex justify-content-between border-bottom py-3"><span>{{ line.name }} x{{ line.quantity }}</span><strong>{{ line.subtotal }} BHD</strong></div> }</div><div class="d-flex justify-content-between pt-4"><span>Total</span><strong class="h4">{{ item.total }} BHD</strong></div></section> } @else { <div class="surface rounded-4 p-4">Loading order...</div> }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class OrderDetailComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly orders = inject(OrderService);
  readonly order = signal<Order | null>(null);
  readonly steps = ['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'];
  constructor() { const id = this.route.snapshot.paramMap.get('id'); if (id) this.orders.get(id).subscribe(order => this.order.set(order)); }
}
