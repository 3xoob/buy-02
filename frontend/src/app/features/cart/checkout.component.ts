import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CartService } from '../../core/cart.service';
import { OrderService } from '../../core/order.service';
import { Cart } from '../../core/models';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <a routerLink="/cart" class="btn btn-link px-0 mb-3">Back to cart</a>
    <section class="row g-4"><div class="col-lg-7"><div class="surface rounded-4 p-4 p-lg-5"><p class="eyebrow mb-2">Checkout</p><h1 class="h3 mb-4">Pay on Delivery</h1>@if (error()) { <div class="alert alert-danger">{{ error() }}</div> }<form [formGroup]="form" (ngSubmit)="submit()"><label class="form-label" for="address">Delivery address</label><textarea id="address" class="form-control" rows="5" formControlName="address"></textarea>@if (form.controls.address.touched && form.controls.address.invalid) { <div class="text-danger small mt-1">Address is required.</div> }<button class="btn btn-primary mt-4" [disabled]="loading() || form.invalid">Confirm Pay on Delivery</button></form></div></div><div class="col-lg-5"><div class="surface rounded-4 p-4"><h2 class="h5">Order review</h2>@for (item of cart()?.items || []; track item.productId) { <div class="d-flex justify-content-between border-bottom py-2"><span>{{ item.name }} x{{ item.quantity }}</span><strong>{{ item.subtotal }} BHD</strong></div> }<div class="d-flex justify-content-between pt-3"><span>Total</span><strong>{{ cart()?.total || 0 }} BHD</strong></div><p class="text-muted small mt-3 mb-0">No online payment is collected. Pay when your order arrives.</p></div></div></section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CheckoutComponent {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly carts = inject(CartService);
  private readonly orders = inject(OrderService);
  private readonly router = inject(Router);
  readonly form = this.fb.group({ address: ['', Validators.required] });
  readonly cart = signal<Cart | null>(null);
  readonly loading = signal(false);
  readonly error = signal('');
  constructor() { this.carts.get().subscribe(cart => this.cart.set(cart)); }
  submit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    this.orders.checkout(this.form.getRawValue().address).subscribe({ next: order => this.router.navigate(['/orders', order.id]), error: err => { this.error.set(err.error?.message ?? 'Checkout failed.'); this.loading.set(false); } });
  }
}
