export type Role = 'CLIENT' | 'SELLER';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatar?: string | null;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  category?: string;
  price: number;
  quantity: number;
  userId: string;
  imageUrls: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface ProductPage {
  content: Product[];
  totalElements: number;
  page: number;
  size: number;
  totalPages: number;
}

export interface ProductQuery {
  q?: string;
  category?: string;
  minPrice?: number | null;
  maxPrice?: number | null;
  sort?: string;
  page?: number;
  size?: number;
}

export interface MediaItem {
  id: string;
  imageUrl: string;
  productId: string;
  sellerId: string;
  contentType: string;
  size: number;
  createdAt: string;
}

export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';

export interface CartItem {
  productId: string;
  sellerId: string;
  name: string;
  price: number;
  quantity: number;
  imageUrl?: string | null;
  subtotal: number;
}

export interface Cart {
  id?: string;
  userId: string;
  items: CartItem[];
  total: number;
  updatedAt?: string;
}

export interface OrderItem extends CartItem {}

export interface Order {
  id: string;
  userId: string;
  sellerIds: string[];
  items: OrderItem[];
  address: string;
  status: OrderStatus;
  paymentMethod: 'PAY_ON_DELIVERY';
  total: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProductMetric {
  productId: string;
  name: string;
  units: number;
  total: number;
}

export interface UserAnalytics {
  totalSpent: number;
  orderCount: number;
  mostBoughtProducts: ProductMetric[];
}

export interface SellerAnalytics {
  revenue: number;
  unitsSold: number;
  orderCount: number;
  bestSellingProducts: ProductMetric[];
}
