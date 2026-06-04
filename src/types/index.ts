export interface User {
  id: string;
  email: string;
  name?: string;
  phone?: string;
  currency: string;
  country?: string;
  walletBalance: number;
  createdAt: number;
  role: 'admin' | 'user';
  wishlist?: string[];
  referredBy?: string;
  affiliateBalance?: number;
  totalVisitors?: number;
  totalDepositors?: number;
  totalBuyers?: number;
  affiliateEarned?: number;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  icon?: string;
  iconUrl?: string;
  sortOrder: number;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  currency: string;
  stockCount: number;
  deliveryType: 'manual' | 'instant';
  status: 'active' | 'inactive';
  isFeatured?: boolean;
  imageUrl?: string;
  iconUrl?: string;
  categoryId: string;
  createdAt: number;
}

export interface Credential {
  id: string;
  productId: string;
  accountData: string; // Encrypted string
  isSold: boolean;
  hiddenForAdmin?: boolean;
  soldToOrderId: string | null;
  buyerId?: string | null;
  createdAt: number;
}

export interface Order {
  id: string;
  buyerId: string;
  productId: string;
  credentialId: string | null;
  amount: number;
  currency: string;
  paymentStatus: 'pending' | 'completed' | 'failed';
  deliveryStatus: 'pending' | 'delivered';
  deliveredAt: number | null;
  createdAt: number;
}

export interface Review {
  id: string;
  productId: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  createdAt: number;
}

export interface Testimonial {
  id: string;
  name: string;
  rating: number;
  content: string;
  imageUrl?: string;
  createdAt: number;
}
