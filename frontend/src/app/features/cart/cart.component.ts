import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartService } from '../../core/cart.service';
import { Cart, CartItem, Product } from '../../core/models';

@Component({
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="hero-panel mb-4"><p class="eyebrow mb-2">Shopping cart</p><h1 class="h2 fw-bold">Review your basket</h1><p class="text-muted mb-0">Update quantities, remove items, then checkout with Pay on Delivery.</p></div>
    @if (error()) { <div class="alert alert-danger">{{ error() }}</div> }
    @if (cart()?.items?.length) {
      <div class="seller-list mb-4">
        @for (item of cart()!.items; track item.productId) {
          <article class="surface seller-row rounded-4 p-3 p-lg-4 d-flex flex-column flex-lg-row gap-3 align-items-lg-center">
            <img class="rounded-3" style="width:96px;height:72px;object-fit:cover" [src]="item.imageUrl || 'assets/product-placeholder.svg'" [alt]="item.name">
            <div class="flex-grow-1"><h2 class="h5 mb-1">{{ item.name }}</h2><p class="text-muted mb-0">{{ item.price }} BHD each · subtotal {{ item.subtotal }} BHD</p></div>
            <div class="d-flex gap-2 align-items-center"><button class="btn btn-outline-primary" type="button" (click)="change(item, -1)">-</button><strong>{{ item.quantity }}</strong><button class="btn btn-outline-primary" type="button" (click)="change(item, 1)">+</button><button class="btn btn-outline-danger" type="button" (click)="remove(item.productId)">Remove</button></div>
          </article>
        }
      </div>
      <section class="surface rounded-4 p-4 d-flex flex-column flex-md-row justify-content-between gap-3 align-items-md-center"><div><span class="text-muted">Total</span><strong class="d-block h3 mb-0">{{ cart()!.total }} BHD</strong></div><a class="btn btn-primary" routerLink="/checkout">Checkout</a></section>
    } @else { <div class="empty-state rounded-4 p-5 text-center"><h2 class="h4">Your cart is empty</h2><p class="text-muted">Add products from the marketplace.</p><a class="btn btn-primary" routerLink="/products">Browse products</a></div> }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CartComponent {
  private readonly carts = inject(CartService);
  readonly cart = signal<Cart | null>(null);
  readonly error = signal('');
  constructor() { this.load(); }
  load() { this.carts.get().subscribe({ next: cart => this.cart.set(cart), error: err => this.error.set(err.error?.message ?? 'Unable to load cart.') }); }
  change(item: CartItem, delta: number) {
    const product = { id: item.productId, userId: item.sellerId, name: item.name, description: '', price: item.price, quantity: 999, imageUrls: item.imageUrl ? [item.imageUrl] : [] } as Product;
    this.carts.update(product, Math.max(1, item.quantity + delta)).subscribe({ next: cart => this.cart.set(cart), error: err => this.error.set(err.error?.message ?? 'Unable to update cart.') });
  }
  remove(productId: string) { this.carts.remove(productId).subscribe({ next: cart => this.cart.set(cart), error: err => this.error.set(err.error?.message ?? 'Unable to remove item.') }); }
}
