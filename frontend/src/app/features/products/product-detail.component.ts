import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Product } from '../../core/models';
import { ProductService } from '../../core/product.service';
import { CartService } from '../../core/cart.service';
import { TokenStorageService } from '../../core/token-storage.service';

@Component({
  standalone: true,
  imports: [RouterLink],
  template: `
    <a routerLink="/products" class="btn btn-link px-0 mb-3">Back to products</a>
    @if (product(); as item) {
      <section class="row g-4 align-items-start">
        <div class="col-lg-6"><img class="product-image w-100 rounded-4 surface" [src]="item.imageUrls[0] || 'assets/product-placeholder.svg'" [alt]="item.name"></div>
        <div class="col-lg-6"><div class="surface rounded-4 p-4 p-lg-5"><p class="eyebrow mb-2">{{ item.category || 'Product detail' }}</p><h1 class="fw-bold">{{ item.name }}</h1><p class="lead text-muted">{{ item.description }}</p><div class="d-flex flex-wrap gap-2 align-items-center mb-4"><span class="price-chip">{{ item.price }} BHD</span><span class="badge qty-badge px-3 py-2">Available quantity: {{ item.quantity }}</span></div>@if (storage.user()) { <button class="btn btn-primary" type="button" [disabled]="item.quantity === 0 || adding()" (click)="add(item)">{{ adding() ? 'Adding...' : 'Add to cart' }}</button> } @else { <a routerLink="/login" class="btn btn-primary">Login to buy</a> } @if (message()) { <p class="text-muted mt-3 mb-0">{{ message() }}</p> }</div></div>
      </section>
    } @else { <div class="surface rounded-4 p-4">Loading product...</div> }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProductDetailComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly products = inject(ProductService);
  private readonly cart = inject(CartService);
  readonly storage = inject(TokenStorageService);
  readonly product = signal<Product | null>(null);
  readonly adding = signal(false);
  readonly message = signal('');

  constructor() {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) this.products.get(id).subscribe(product => this.product.set(product));
  }

  add(product: Product) {
    this.adding.set(true);
    this.cart.add(product).subscribe({ next: () => { this.message.set('Added to cart.'); this.adding.set(false); }, error: err => { this.message.set(err.error?.message ?? 'Unable to add item.'); this.adding.set(false); } });
  }
}
