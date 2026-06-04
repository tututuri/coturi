import { db } from './firebase';
import { collection, doc, setDoc, getDocs, writeBatch } from 'firebase/firestore';

export async function seedDemoData() {
  // Categories
  const categories = [
    { id: 'cat_streaming', name: 'Streaming', slug: 'streaming', sortOrder: 1, icon: 'Tv' },
    { id: 'cat_gaming', name: 'Gaming', slug: 'gaming', sortOrder: 2, icon: 'Gamepad2' },
    { id: 'cat_social', name: 'Social', slug: 'social', sortOrder: 3, icon: 'Users' },
    { id: 'cat_productivity', name: 'Productivity', slug: 'productivity', sortOrder: 4, icon: 'Layout' }
  ];

  for (const cat of categories) {
    try {
      const ref = doc(db, 'categories', cat.id);
      await setDoc(ref, cat);
    } catch(e: any) { throw new Error(`Category ${cat.id} fail: ` + e.message); }
  }

  // Products
  const products = [
    {
      id: 'prod_netflix',
      name: 'Netflix Premium (1 Month)',
      description: 'Shared Netflix account. Full HD streaming across 4 devices.',
      price: 4500,
      currency: 'NGN',
      stockCount: 15,
      deliveryType: 'instant',
      status: 'active',
      categoryId: 'cat_streaming',
      createdAt: Date.now(),
      imageUrl: 'https://images.unsplash.com/photo-1522869635100-9f4c5e86aa37?w=800&q=80',
    },
    {
      id: 'prod_spotify',
      name: 'Spotify Premium (3 Months)',
      description: 'Ad-free music listening. Download to listen offline.',
      price: 2500,
      currency: 'NGN',
      stockCount: 50,
      deliveryType: 'instant',
      status: 'active',
      categoryId: 'cat_streaming',
      createdAt: Date.now() - 10000,
      imageUrl: 'https://images.unsplash.com/photo-1614680376593-902f74cf0d41?w=800&q=80',
    },
    {
      id: 'prod_psplus',
      name: 'PlayStation Plus Essential',
      description: 'Online multiplayer, monthly games, and exclusive discounts.',
      price: 15000,
      currency: 'NGN',
      stockCount: 5,
      deliveryType: 'manual',
      status: 'active',
      categoryId: 'cat_gaming',
      createdAt: Date.now() - 20000,
      imageUrl: 'https://images.unsplash.com/photo-1606144042873-45c117d7ebd1?w=800&q=80',
    },
    {
      id: 'prod_prime',
      name: 'Amazon Prime Video (1 Month)',
      description: 'Exclusive Amazon Prime Video account.',
      price: 3000,
      currency: 'NGN',
      stockCount: 10,
      deliveryType: 'instant',
      status: 'active',
      categoryId: 'cat_streaming',
      createdAt: Date.now() - 30000,
      imageUrl: 'https://images.unsplash.com/photo-1586899028174-e7098604235b?w=800&q=80',
    },
    {
      id: 'prod_chatgpt',
      name: 'ChatGPT Plus (Shared)',
      description: 'Unlimited access to GPT-4 features.',
      price: 5000,
      currency: 'NGN',
      stockCount: 20,
      deliveryType: 'instant',
      status: 'active',
      categoryId: 'cat_productivity',
      createdAt: Date.now() - 40000,
      imageUrl: 'https://images.unsplash.com/photo-1684369408272-9db8e3f42b8e?w=800&q=80',
    }
  ];

  for (const prod of products) {
    try {
      const ref = doc(db, 'products', prod.id);
      await setDoc(ref, prod);
    } catch(e: any) { throw new Error(`Product ${prod.id} fail: ` + e.message); }
  }

  // Payment Methods
  const paymentMethods = [
    {
      id: 'pm_bank1',
      name: 'GTBank - Turi Socials',
      type: 'bank_transfer',
      category: 'bank',
      isActive: true,
      sortOrder: 1,
      accountDetails: 'Account Number: 0123456789\nAccount Name: Turi Socials',
      instructions: 'Please transfer exactly the deposit amount. Use your email as the reference.'
    },
    {
      id: 'pm_crypto1',
      name: 'USDT (TRC20)',
      type: 'crypto',
      category: 'crypto',
      isActive: true,
      sortOrder: 2,
      accountDetails: 'Wallet Address: T1234567890abcdefghijklmno',
      instructions: 'Send USDT (TRC20 network only).'
    }
  ];

  for (const pm of paymentMethods) {
    try {
      const ref = doc(db, 'paymentMethods', pm.id);
      await setDoc(ref, pm);
    } catch(e: any) { throw new Error(`PaymentMethod ${pm.id} fail: ` + e.message); }
  }

  // Create credentials for products
  const credBatch = writeBatch(db);
  for (let i = 0; i < 5; i++) {
    const ref = doc(collection(db, 'credentials'));
    credBatch.set(ref, {
      productId: 'prod_netflix',
      accountData: `netflix${i}@turisocials.example.com|pass${i}`,
      isSold: false,
      createdAt: Date.now()
    });
  }
  for (let i = 0; i < 10; i++) {
    const ref = doc(collection(db, 'credentials'));
    credBatch.set(ref, {
      productId: 'prod_spotify',
      accountData: `spotify${i}@turisocials.example.com|pass${i}`,
      isSold: false,
      createdAt: Date.now()
    });
  }

  try {
    await credBatch.commit();
  } catch(e: any) { throw new Error(`Credentials batch fail: ` + e.message); }
}
