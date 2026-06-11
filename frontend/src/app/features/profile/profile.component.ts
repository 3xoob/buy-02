import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { switchMap } from 'rxjs';
import { AuthService } from '../../core/auth.service';
import { UserAnalytics } from '../../core/models';
import { OrderService } from '../../core/order.service';
import { TokenStorageService } from '../../core/token-storage.service';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <section class="row g-4"><div class="col-lg-7"><div class="card p-4 p-lg-5">
      <h1 class="h3 mb-4">Profile</h1>
      @if (message()) { <div class="alert alert-success">{{ message() }}</div> }
      @if (error()) { <div class="alert alert-danger">{{ error() }}</div> }
      <form [formGroup]="form" (ngSubmit)="submit()">
        <label class="form-label" for="name">Name</label><input id="name" class="form-control mb-3" formControlName="name">

        <div class="d-flex align-items-center gap-3 mb-3">
          @if (avatarPreview() || storage.user()?.avatar; as avatar) {
            <img [src]="avatar" alt="Profile avatar preview" class="rounded-circle object-fit-cover border" width="88" height="88">
          } @else {
            <div class="rounded-circle border d-flex align-items-center justify-content-center text-muted" style="width: 88px; height: 88px;">No avatar</div>
          }
          <div class="flex-grow-1">
            <label class="form-label" for="avatar">Upload avatar from your device</label>
            <input id="avatar" type="file" class="form-control" accept="image/png,image/jpeg,image/gif,image/webp" (change)="selectAvatar($event)">
            <div class="form-text">PNG, JPG, GIF, or WebP. Max 2 MB.</div>
          </div>
        </div>

        <p class="text-muted">Email: {{ storage.user()?.email }}<br>Role: {{ storage.user()?.role }}</p>
        <button class="btn btn-primary" [disabled]="form.invalid || loading()">{{ loading() ? 'Saving...' : 'Save profile' }}</button>
      </form>
    </div></div><div class="col-lg-5"><div class="surface rounded-4 p-4"><p class="eyebrow mb-2">Buying analytics</p><div class="row g-3 mb-3"><div class="col-6"><div class="metric-panel rounded-4 p-3"><span class="text-muted">Spent</span><strong class="d-block h3">{{ analytics()?.totalSpent || 0 }}</strong></div></div><div class="col-6"><div class="metric-panel rounded-4 p-3"><span class="text-muted">Orders</span><strong class="d-block h3">{{ analytics()?.orderCount || 0 }}</strong></div></div></div><h2 class="h6">Most bought products</h2>@for (item of analytics()?.mostBoughtProducts || []; track item.productId) { <div class="d-flex justify-content-between border-bottom py-2"><span>{{ item.name }}</span><strong>{{ item.units }} units</strong></div> } @empty { <p class="text-muted mb-0">No purchases yet.</p> }</div></div></section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProfileComponent {
  private static readonly maxAvatarSize = 2 * 1024 * 1024;
  readonly storage = inject(TokenStorageService);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly auth = inject(AuthService);
  private readonly orders = inject(OrderService);
  readonly loading = signal(false);
  readonly message = signal('');
  readonly error = signal('');
  readonly avatarPreview = signal<string | null>(null);
  readonly analytics = signal<UserAnalytics | null>(null);
  private selectedAvatar: File | null = null;
  readonly form = this.fb.group({ name: [this.storage.user()?.name ?? '', Validators.required] });

  constructor() { this.orders.userAnalytics().subscribe({ next: data => this.analytics.set(data), error: () => undefined }); }

  selectAvatar(event: Event) {
    this.message.set('');
    this.error.set('');
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    this.selectedAvatar = null;
    this.avatarPreview.set(null);
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      this.error.set('Please select an image file.');
      input.value = '';
      return;
    }
    if (file.size > ProfileComponent.maxAvatarSize) {
      this.error.set('Avatar must be 2 MB or smaller.');
      input.value = '';
      return;
    }
    this.selectedAvatar = file;
    this.avatarPreview.set(URL.createObjectURL(file));
  }

  submit() {
    if (this.form.invalid) return;
    this.loading.set(true);
    this.message.set('');
    this.error.set('');
    const avatar = this.selectedAvatar;
    const profileRequest = this.auth.updateProfile(this.form.getRawValue());
    const request = avatar ? profileRequest.pipe(switchMap(() => this.auth.uploadAvatar(avatar))) : profileRequest;
    request.subscribe({
      next: () => { this.message.set('Profile updated.'); this.loading.set(false); this.selectedAvatar = null; },
      error: () => { this.error.set('Profile could not be updated.'); this.loading.set(false); }
    });
  }
}
