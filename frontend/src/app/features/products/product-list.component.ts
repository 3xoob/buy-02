import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ProductService } from '../../core/product.service';
import { Product, ProductPage } from '../../core/models';

@Component({
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <header class="hero-panel mb-4 mb-lg-5">
      <p class="eyebrow mb-2">Marketplace</p>
      <h1 class="display-6 fw-bold mb-2">Search local finds from real sellers</h1>
      <p class="text-muted mb-0 col-lg-7">Use keywords, category, price filters, sorting, and pagination to narrow the catalog.</p>
    </header>
    <form class="surface rounded-4 p-3 p-lg-4 mb-4" (ngSubmit)="search(0)">
      <div class="row g-3 align-items-end">
        <div class="col-lg-4"><label class="form-label" for="q">Keyword</label><input id="q" class="form-control" name="q" [(ngModel)]="q" placeholder="Search products"></div>
        <div class="col-md-6 col-lg-2"><label class="form-label" for="category">Category</label><input id="category" class="form-control" name="category" [(ngModel)]="category" placeholder="General"></div>
        <div class="col-6 col-lg-2"><label class="form-label" for="min">Min</label><input id="min" class="form-control" type="number" name="minPrice" [(ngModel)]="minPrice"></div>
        <div class="col-6 col-lg-2"><label class="form-label" for="max">Max</label><input id="max" class="form-control" type="number" name="maxPrice" [(ngModel)]="maxPrice"></div>
        <div class="col-md-6 col-lg-2"><label class="form-label" for="sort">Sort</label><select id="sort" class="form-select" name="sort" [(ngModel)]="sort"><option value="newest">Newest</option><option value="priceAsc">Price low</option><option value="priceDesc">Price high</option><option value="name">Name</option></select></div>
        <div class="col-12"><button class="btn btn-primary" type="submit">Apply filters</button><button class="btn btn-link" type="button" (click)="reset()">Reset</button></div>
      </div>
    </form>
    @if (loading()) { <div class="surface rounded-4 p-4">Loading products...</div> }
    @else if (products().length === 0) {
      <div class="empty-state rounded-4 p-5 text-center"><h2 class="h4">No products available yet</h2><p class="text-muted mb-0">Seller products will appear here after they are created.</p></div>
    } @else {
      <div class="product-grid">
        @for (product of products(); track product.id) {
          <article class="card market-card rounded-4 overflow-hidden h-100">
            <img class="product-image w-100" [src]="cover(product)" [alt]="product.name">
            <div class="p-4 d-flex flex-column h-100">
              <h2 class="h5">{{ product.name }}</h2>
              <p class="text-muted flex-grow-1">{{ product.description }}</p>
              <div class="d-flex justify-content-between align-items-center mb-3"><span class="price-chip">{{ product.price }} BHD</span><span class="badge qty-badge">{{ product.category || 'General' }}</span></div>
              <a class="btn btn-outline-primary" [routerLink]="['/products', product.id]">View details</a>
            </div>
          </article>
        }
      </div>
      <div class="d-flex justify-content-between align-items-center mt-4">
        <button class="btn btn-outline-primary" type="button" [disabled]="page().page === 0" (click)="search(page().page - 1)">Previous</button>
        <span class="text-muted">Page {{ page().page + 1 }} of {{ page().totalPages || 1 }} · {{ page().totalElements }} products</span>
        <button class="btn btn-outline-primary" type="button" [disabled]="page().page + 1 >= page().totalPages" (click)="search(page().page + 1)">Next</button>
      </div>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProductListComponent {
  private readonly productService = inject(ProductService);
  readonly products = signal<Product[]>([]);
  readonly page = signal<ProductPage>({ content: [], totalElements: 0, page: 0, size: 12, totalPages: 0 });
  readonly loading = signal(true);
  q = '';
  category = '';
  minPrice: number | null = null;
  maxPrice: number | null = null;
  sort = 'newest';

  constructor() {
    this.search(0);
  }

  search(page: number) {
    this.loading.set(true);
    this.productService.search({ q: this.q, category: this.category, minPrice: this.minPrice, maxPrice: this.maxPrice, sort: this.sort, page, size: 12 }).subscribe({ next: result => { this.page.set(result); this.products.set(result.content); this.loading.set(false); }, error: () => this.loading.set(false) });
  }

  reset() { this.q = ''; this.category = ''; this.minPrice = null; this.maxPrice = null; this.sort = 'newest'; this.search(0); }

  cover(product: Product) { return product.imageUrls?.[0] || 'assets/product-placeholder.svg'; }
}
