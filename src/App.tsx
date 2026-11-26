import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Image as ImageIcon,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Upload,
  X,
} from 'lucide-react';

type Category = 'Dresses' | 'Tops' | 'Sets';
type FilterCategory = 'All' | Category;
type Size = 'S' | 'M' | 'L' | 'XL';

interface Product {
  id: string;
  name: string;
  price: number;
  category: Category;
  image: string;
}

interface CartItem {
  product: Product;
  size: Size;
  quantity: number;
}

interface OrderConfirmation {
  orderNumber: string;
  itemCount: number;
  total: number;
}

const CATEGORIES: FilterCategory[] = ['All', 'Dresses', 'Tops', 'Sets'];
const PRODUCT_CATEGORIES: Category[] = ['Dresses', 'Tops', 'Sets'];
const SIZES: Size[] = ['S', 'M', 'L', 'XL'];

const DEFAULT_HERO_IMAGE = '/src/assets/images/hero_medra_atelier_1795689901237.jpg';

const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'medra-1',
    name: 'Alabaster Draped Silk Midi Dress',
    price: 340,
    category: 'Dresses',
    image: '/src/assets/images/dress_silk_ivory_1795689902500.jpg',
  },
  {
    id: 'medra-2',
    name: 'Noir Linen Column Dress',
    price: 295,
    category: 'Dresses',
    image: '/src/assets/images/dress_noir_linen_1795689902852.jpg',
  },
  {
    id: 'medra-3',
    name: 'Champagne Organza Tie Blouse',
    price: 215,
    category: 'Tops',
    image: '/src/assets/images/top_organza_blouse_1795689903718.jpg',
  },
  {
    id: 'medra-4',
    name: 'Ecru Tailored Vest & Trouser Set',
    price: 420,
    category: 'Sets',
    image: '/src/assets/images/set_tailored_ecru_1795689904339.jpg',
  },
];

const STORAGE_KEYS = {
  products: 'medra_collection_products_v1',
  hero: 'medra_collection_hero_v1',
};

function formatPrice(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
  }).format(amount);
}

function readImageAsDataUrl(file: File, maxDimension = 1600): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) {
        reject(new Error('Invalid image file.'));
        return;
      }

      const img = new Image();
      img.onload = () => {
        const largestSide = Math.max(img.width, img.height);
        if (largestSide <= maxDimension) {
          resolve(result);
          return;
        }
        const scale = maxDimension / largestSide;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(result);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.88));
      };
      img.onerror = () => resolve(result);
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

function SafeImage({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  if (hasError || !src) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-[#EFEAE2] p-6 text-center text-[#6E675F]">
        <ImageIcon className="mb-2 h-7 w-7 stroke-[1.25]" aria-hidden="true" />
        <span className="text-xs tracking-wide">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}

export default function App() {
  const [products, setProducts] = useState<Product[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.products);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage read errors and use defaults
    }
    return INITIAL_PRODUCTS;
  });

  const [heroImage, setHeroImage] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.hero);
      if (saved) return saved;
    } catch {
      // Ignore storage read errors and use default hero
    }
    return DEFAULT_HERO_IMAGE;
  });

  const [activeCategory, setActiveCategory] = useState<FilterCategory>('All');
  const [viewMode, setViewMode] = useState<'storefront' | 'admin'>('storefront');
  const [selectedSizes, setSelectedSizes] = useState<Record<string, Size>>({});
  const [addedFeedbackId, setAddedFeedbackId] = useState<string | null>(null);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [orderConfirmation, setOrderConfirmation] = useState<OrderConfirmation | null>(null);

  // Admin form state
  const [newName, setNewName] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newCategory, setNewCategory] = useState<Category>('Dresses');
  const [newImagePreview, setNewImagePreview] = useState<string>('');
  const [adminMessage, setAdminMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );
  const productFileInputRef = useRef<HTMLInputElement | null>(null);
  const heroFileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.products, JSON.stringify(products));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [products]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.hero, heroImage);
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [heroImage]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isCartOpen) {
        setIsCartOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isCartOpen]);

  const filteredProducts = useMemo(() => {
    if (activeCategory === 'All') return products;
    return products.filter((item) => item.category === activeCategory);
  }, [products, activeCategory]);

  const cartItemCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart],
  );

  const cartTotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0),
    [cart],
  );

  const getSizeForProduct = (productId: string): Size => selectedSizes[productId] ?? 'M';

  const handleSelectSize = (productId: string, size: Size) => {
    setSelectedSizes((prev) => ({ ...prev, [productId]: size }));
  };

  const handleAddToCart = (product: Product) => {
    const size = getSizeForProduct(product.id);
    setOrderConfirmation(null);

    setCart((prev) => {
      const existingIndex = prev.findIndex(
        (entry) => entry.product.id === product.id && entry.size === size,
      );
      if (existingIndex > -1) {
        return prev.map((entry, idx) =>
          idx === existingIndex ? { ...entry, quantity: entry.quantity + 1 } : entry,
        );
      }
      return [...prev, { product, size, quantity: 1 }];
    });

    setAddedFeedbackId(product.id);
    window.setTimeout(() => {
      setAddedFeedbackId((current) => (current === product.id ? null : current));
    }, 1200);
  };

  const handleUpdateCartQuantity = (productId: string, size: Size, delta: number) => {
    setCart((prev) =>
      prev
        .map((entry) =>
          entry.product.id === productId && entry.size === size
            ? { ...entry, quantity: entry.quantity + delta }
            : entry,
        )
        .filter((entry) => entry.quantity > 0),
    );
  };

  const handleRemoveFromCart = (productId: string, size: Size) => {
    setCart((prev) =>
      prev.filter((entry) => !(entry.product.id === productId && entry.size === size)),
    );
  };

  const handlePlaceOrder = () => {
    if (cart.length === 0) return;
    const randomCode = Math.floor(1000 + Math.random() * 9000);
    setOrderConfirmation({
      orderNumber: `MC-${randomCode}`,
      itemCount: cartItemCount,
      total: cartTotal,
    });
    setCart([]);
  };

  const handleProductPhotoChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readImageAsDataUrl(file);
      setNewImagePreview(dataUrl);
      setAdminMessage(null);
    } catch {
      setAdminMessage({ type: 'error', text: 'Unable to read the selected image. Please try another file.' });
    }
  };

  const handleAddProduct = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmedName = newName.trim();
    const parsedPrice = Number(newPrice);

    if (!newImagePreview) {
      setAdminMessage({ type: 'error', text: 'Please upload a photo for the clothing item.' });
      return;
    }
    if (!trimmedName) {
      setAdminMessage({ type: 'error', text: 'Please enter an item name.' });
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setAdminMessage({ type: 'error', text: 'Please enter a valid price greater than 0.' });
      return;
    }

    const newProduct: Product = {
      id: `medra-${Date.now()}`,
      name: trimmedName,
      price: parsedPrice,
      category: newCategory,
      image: newImagePreview,
    };

    setProducts((prev) => [newProduct, ...prev]);
    setNewName('');
    setNewPrice('');
    setNewCategory('Dresses');
    setNewImagePreview('');
    if (productFileInputRef.current) {
      productFileInputRef.current.value = '';
    }
    setAdminMessage({ type: 'success', text: `"${trimmedName}" was added to your store.` });
  };

  const handleDeleteProduct = (productId: string) => {
    setProducts((prev) => prev.filter((item) => item.id !== productId));
    setCart((prev) => prev.filter((entry) => entry.product.id !== productId));
  };

  const handleHeroPhotoChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readImageAsDataUrl(file, 1920);
      setHeroImage(dataUrl);
      setAdminMessage({ type: 'success', text: 'Hero banner photo updated.' });
    } catch {
      setAdminMessage({ type: 'error', text: 'Unable to load the selected hero photo.' });
    } finally {
      if (heroFileInputRef.current) {
        heroFileInputRef.current.value = '';
      }
    }
  };

  const handleResetHero = () => {
    setHeroImage(DEFAULT_HERO_IMAGE);
    setAdminMessage({ type: 'success', text: 'Hero banner restored to the default lookbook image.' });
  };

  const scrollToCollection = () => {
    const el = document.getElementById('collection-grid');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleCategoryClick = (category: FilterCategory) => {
    setActiveCategory(category);
    if (viewMode === 'admin') {
      setViewMode('storefront');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5] text-[#111111]">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-[#111111]/10 bg-[#FAF8F5]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 sm:px-8 lg:px-10">
          {/* Brand Wordmark */}
          <button
            type="button"
            onClick={() => {
              setViewMode('storefront');
              setActiveCategory('All');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="font-display text-xl sm:text-2xl font-medium tracking-[0.14em] uppercase text-[#111111] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111111]"
          >
            MEDRA COLLECTION
          </button>

          {/* Desktop Category Tabs */}
          <nav
            aria-label="Product categories"
            className="hidden md:flex items-center gap-7"
          >
            {CATEGORIES.map((category) => {
              const isActive = viewMode === 'storefront' && activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => handleCategoryClick(category)}
                  className={`relative py-1.5 text-sm tracking-wide transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111111] ${
                    isActive
                      ? 'font-medium text-[#111111]'
                      : 'text-[#635E58] hover:text-[#111111]'
                  }`}
                >
                  {category}
                  <span
                    className={`absolute inset-x-0 -bottom-0.5 h-[1.5px] bg-[#111111] transition-transform duration-200 origin-left ${
                      isActive ? 'scale-x-100' : 'scale-x-0'
                    }`}
                  />
                </button>
              );
            })}
          </nav>

          {/* Right Actions: Admin Toggle + Cart */}
          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            <button
              type="button"
              onClick={() => {
                setAdminMessage(null);
                setViewMode((prev) => (prev === 'storefront' ? 'admin' : 'storefront'));
              }}
              className={`px-3.5 py-2 text-xs sm:text-sm font-medium tracking-wide border transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111] ${
                viewMode === 'admin'
                  ? 'border-[#111111] bg-[#111111] text-[#FAF8F5]'
                  : 'border-[#111111]/20 bg-white text-[#111111] hover:border-[#111111]'
              }`}
            >
              {viewMode === 'admin' ? 'Back to Storefront' : 'Admin / Upload Photos'}
            </button>

            <button
              type="button"
              onClick={() => {
                setOrderConfirmation(null);
                setIsCartOpen(true);
              }}
              aria-label={`Open shopping cart with ${cartItemCount} items`}
              className="inline-flex items-center gap-2 bg-[#111111] px-4 py-2 text-xs sm:text-sm font-medium tracking-wide text-[#FAF8F5] transition-colors duration-150 hover:bg-[#2B2927] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]"
            >
              <ShoppingBag className="h-4 w-4 stroke-[1.5]" aria-hidden="true" />
              <span>Cart</span>
              <span className="tabular-nums">({cartItemCount})</span>
            </button>
          </div>
        </div>

        {/* Mobile Category Filter Strip */}
        {viewMode === 'storefront' && (
          <div className="flex md:hidden items-center gap-5 overflow-x-auto border-t border-[#111111]/8 px-5 py-2.5">
            {CATEGORIES.map((category) => {
              const isActive = activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => handleCategoryClick(category)}
                  className={`py-1 text-sm whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'font-medium text-[#111111] underline underline-offset-4'
                      : 'text-[#635E58]'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {viewMode === 'storefront' ? (
          <>
            {/* Hero Banner */}
            <section className="relative w-full overflow-hidden bg-[#ECE6DD]">
              <div className="relative h-[440px] sm:h-[540px] lg:h-[620px] w-full">
                <SafeImage
                  src={heroImage}
                  alt="Medra Collection seasonal lookbook"
                  className="h-full w-full object-cover object-center"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-black/10"
                  aria-hidden="true"
                />
                <div className="absolute inset-0 mx-auto flex max-w-7xl flex-col justify-end px-5 pb-12 sm:px-8 sm:pb-16 lg:px-10 lg:pb-20">
                  <div className="max-w-xl text-[#FAF8F5]">
                    <p className="mb-3 text-xs font-medium tracking-[0.2em] uppercase text-[#FAF8F5]/85">
                      Autumn Atelier Edit
                    </p>
                    <h1
                      className="font-display text-4xl sm:text-5xl lg:text-6xl font-normal leading-[1.08] tracking-tight"
                      style={{ textWrap: 'balance' }}
                    >
                      Quietly tailored silhouettes in silk and linen.
                    </h1>
                    <p className="mt-4 max-w-md text-sm sm:text-base leading-relaxed text-[#FAF8F5]/85">
                      Thoughtful proportions, natural textiles, and effortless drape designed for
                      warm-weather layering and evening ease.
                    </p>
                    <div className="mt-7">
                      <button
                        type="button"
                        onClick={scrollToCollection}
                        className="inline-flex items-center justify-center bg-[#FAF8F5] px-7 py-3.5 text-sm font-medium tracking-wide text-[#111111] transition-all duration-150 hover:bg-white hover:-translate-y-0.5 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FAF8F5]"
                      >
                        Shop New Arrivals
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Product Grid Section */}
            <section
              id="collection-grid"
              className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16 lg:px-10 lg:py-20"
            >
              <div className="mb-8 flex flex-wrap items-baseline justify-between gap-4 border-b border-[#111111]/10 pb-5">
                <div>
                  <h2 className="font-display text-3xl sm:text-4xl font-normal tracking-tight text-[#111111]">
                    {activeCategory === 'All' ? 'The Collection' : activeCategory}
                  </h2>
                </div>
                <p className="text-sm text-[#635E58] tabular-nums">
                  {filteredProducts.length} {filteredProducts.length === 1 ? 'Piece' : 'Pieces'}
                </p>
              </div>

              {filteredProducts.length === 0 ? (
                <div className="border border-[#111111]/10 bg-white px-6 py-16 text-center">
                  <p className="font-display text-2xl text-[#111111]">
                    No garments in {activeCategory} yet
                  </p>
                  <p className="mt-2 text-sm text-[#635E58]">
                    Upload your own pieces from the Admin Panel or view all available items.
                  </p>
                  <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                    {activeCategory !== 'All' && (
                      <button
                        type="button"
                        onClick={() => setActiveCategory('All')}
                        className="border border-[#111111] px-5 py-2.5 text-sm font-medium text-[#111111] transition-colors hover:bg-[#111111] hover:text-[#FAF8F5] cursor-pointer"
                      >
                        View All Pieces
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setViewMode('admin')}
                      className="bg-[#111111] px-5 py-2.5 text-sm font-medium text-[#FAF8F5] transition-colors hover:bg-[#2B2927] cursor-pointer"
                    >
                      Open Admin Panel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-x-7">
                  {filteredProducts.map((product) => {
                    const selectedSize = getSizeForProduct(product.id);
                    const justAdded = addedFeedbackId === product.id;

                    return (
                      <article
                        key={product.id}
                        className="group flex flex-col bg-white border border-[#111111]/8 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_-12px_rgba(17,17,17,0.14)]"
                      >
                        {/* Product Image */}
                        <div className="aspect-[3/4] w-full overflow-hidden bg-[#F2EDE6]">
                          <SafeImage
                            src={product.image}
                            alt={product.name}
                            className="h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                          />
                        </div>

                        {/* Product Details */}
                        <div className="flex flex-1 flex-col justify-between p-5">
                          <div>
                            <p className="text-xs tracking-[0.12em] uppercase text-[#756F68]">
                              {product.category}
                            </p>
                            <h3 className="mt-1.5 text-base font-medium leading-snug text-[#111111]">
                              {product.name}
                            </h3>
                            <p className="mt-1.5 text-[15px] font-medium text-[#111111] tabular-nums">
                              {formatPrice(product.price)}
                            </p>
                          </div>

                          <div className="mt-5 pt-4 border-t border-[#111111]/8">
                            {/* Size Selector */}
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs text-[#635E58]">Size</span>
                              <div className="flex items-center gap-1.5" role="group" aria-label={`Select size for ${product.name}`}>
                                {SIZES.map((size) => {
                                  const active = selectedSize === size;
                                  return (
                                    <button
                                      key={size}
                                      type="button"
                                      onClick={() => handleSelectSize(product.id, size)}
                                      aria-pressed={active}
                                      className={`h-8 w-8 text-xs font-medium transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111] ${
                                        active
                                          ? 'bg-[#111111] text-[#FAF8F5]'
                                          : 'border border-[#111111]/15 bg-[#FAF8F5] text-[#111111] hover:border-[#111111]'
                                      }`}
                                    >
                                      {size}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            {/* Add to Cart Button */}
                            <button
                              type="button"
                              onClick={() => handleAddToCart(product)}
                              className={`mt-4 flex w-full items-center justify-center gap-2 py-3 px-4 text-sm font-medium tracking-wide transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111] ${
                                justAdded
                                  ? 'bg-[#2C2A27] text-[#FAF8F5]'
                                  : 'bg-[#111111] text-[#FAF8F5] hover:bg-[#2C2A27]'
                              }`}
                            >
                              {justAdded ? (
                                <>
                                  <Check className="h-4 w-4 stroke-[2]" aria-hidden="true" />
                                  <span>Added to Cart</span>
                                </>
                              ) : (
                                <span>Add to Cart</span>
                              )}
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        ) : (
          /* Admin Panel: Photo Upload & Store Manager */
          <section className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-14 lg:px-10">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[#111111]/12 pb-6">
              <div>
                <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#756F68]">
                  Store Manager
                </p>
                <h1 className="mt-1 font-display text-3xl sm:text-4xl font-normal tracking-tight text-[#111111]">
                  Photo Upload &amp; Inventory
                </h1>
              </div>
              <button
                type="button"
                onClick={() => setViewMode('storefront')}
                className="border border-[#111111]/25 bg-white px-5 py-2.5 text-sm font-medium text-[#111111] transition-colors hover:border-[#111111] cursor-pointer"
              >
                View Live Storefront
              </button>
            </div>

            {adminMessage && (
              <div
                role="status"
                className={`mb-8 flex items-center justify-between gap-4 border px-4 py-3 text-sm ${
                  adminMessage.type === 'success'
                    ? 'border-[#111111]/20 bg-white text-[#111111]'
                    : 'border-red-300 bg-red-50 text-red-900'
                }`}
              >
                <span>{adminMessage.text}</span>
                <button
                  type="button"
                  onClick={() => setAdminMessage(null)}
                  aria-label="Dismiss message"
                  className="p-1 text-current/70 hover:text-current cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
              {/* Left Column: Add Item Form & Hero Banner Upload */}
              <div className="space-y-8 lg:col-span-5">
                {/* Add New Clothing Item */}
                <form
                  onSubmit={handleAddProduct}
                  className="border border-[#111111]/10 bg-white p-6 sm:p-7"
                >
                  <h2 className="font-display text-2xl font-normal text-[#111111]">
                    Add New Clothing Item
                  </h2>
                  <p className="mt-1 text-sm text-[#635E58]">
                    Upload a garment photo from your device and publish it straight to the store.
                  </p>

                  {/* Photo Upload Input & Live Preview */}
                  <div className="mt-5">
                    <label
                      htmlFor="product-photo-upload"
                      className="block text-xs font-medium tracking-wide uppercase text-[#635E58]"
                    >
                      Garment Photo
                    </label>
                    <label
                      htmlFor="product-photo-upload"
                      className="mt-2 flex cursor-pointer flex-col items-center justify-center border border-dashed border-[#111111]/25 bg-[#FAF8F5] p-5 text-center transition-colors hover:border-[#111111]"
                    >
                      {newImagePreview ? (
                        <div className="w-full">
                          <div className="mx-auto aspect-[3/4] w-40 overflow-hidden bg-[#EFEAE2]">
                            <img
                              src={newImagePreview}
                              alt="New garment preview"
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <span className="mt-3 inline-block text-xs font-medium text-[#111111] underline underline-offset-4">
                            Choose a different photo
                          </span>
                        </div>
                      ) : (
                        <>
                          <Upload className="h-6 w-6 text-[#635E58] stroke-[1.5]" aria-hidden="true" />
                          <span className="mt-2.5 text-sm font-medium text-[#111111]">
                            Click to upload photo
                          </span>
                          <span className="mt-1 text-xs text-[#635E58]">
                            JPG, PNG, or WEBP from your device
                          </span>
                        </>
                      )}
                      <input
                        ref={productFileInputRef}
                        id="product-photo-upload"
                        type="file"
                        accept="image/*"
                        onChange={handleProductPhotoChange}
                        className="sr-only"
                      />
                    </label>
                  </div>

                  {/* Item Name */}
                  <div className="mt-5">
                    <label
                      htmlFor="item-name"
                      className="block text-xs font-medium tracking-wide uppercase text-[#635E58]"
                    >
                      Item Name
                    </label>
                    <input
                      id="item-name"
                      type="text"
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      placeholder="e.g. Silk Bias Slip Dress"
                      className="mt-2 w-full border border-[#111111]/20 bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#111111] placeholder:text-[#8E8880] focus:border-[#111111] focus:bg-white focus:outline-none"
                    />
                  </div>

                  {/* Price & Category Row */}
                  <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="item-price"
                        className="block text-xs font-medium tracking-wide uppercase text-[#635E58]"
                      >
                        Price (USD)
                      </label>
                      <input
                        id="item-price"
                        type="number"
                        min="1"
                        step="0.01"
                        value={newPrice}
                        onChange={(e) => setNewPrice(e.target.value)}
                        placeholder="240"
                        className="mt-2 w-full border border-[#111111]/20 bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#111111] tabular-nums placeholder:text-[#8E8880] focus:border-[#111111] focus:bg-white focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="item-category"
                        className="block text-xs font-medium tracking-wide uppercase text-[#635E58]"
                      >
                        Category
                      </label>
                      <select
                        id="item-category"
                        value={newCategory}
                        onChange={(e) => setNewCategory(e.target.value as Category)}
                        className="mt-2 w-full border border-[#111111]/20 bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#111111] focus:bg-white focus:outline-none"
                      >
                        {PRODUCT_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="mt-6 w-full bg-[#111111] px-5 py-3 text-sm font-medium tracking-wide text-[#FAF8F5] transition-colors hover:bg-[#2C2A27] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]"
                  >
                    Add Item to Store
                  </button>
                </form>

                {/* Hero Banner Upload Manager */}
                <div className="border border-[#111111]/10 bg-white p-6 sm:p-7">
                  <h2 className="font-display text-2xl font-normal text-[#111111]">
                    Hero Banner Photo
                  </h2>
                  <p className="mt-1 text-sm text-[#635E58]">
                    Replace the main storefront banner image with a photo from your device.
                  </p>

                  <div className="mt-4 aspect-video w-full overflow-hidden bg-[#EFEAE2]">
                    <SafeImage
                      src={heroImage}
                      alt="Current hero banner preview"
                      className="h-full w-full object-cover"
                    />
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    <label
                      htmlFor="hero-photo-upload"
                      className="inline-flex items-center gap-2 bg-[#111111] px-4 py-2.5 text-sm font-medium text-[#FAF8F5] transition-colors hover:bg-[#2C2A27] cursor-pointer"
                    >
                      <Upload className="h-4 w-4 stroke-[1.5]" aria-hidden="true" />
                      <span>Change Hero Banner</span>
                      <input
                        ref={heroFileInputRef}
                        id="hero-photo-upload"
                        type="file"
                        accept="image/*"
                        onChange={handleHeroPhotoChange}
                        className="sr-only"
                      />
                    </label>

                    {heroImage !== DEFAULT_HERO_IMAGE && (
                      <button
                        type="button"
                        onClick={handleResetHero}
                        className="border border-[#111111]/20 px-4 py-2.5 text-sm font-medium text-[#111111] transition-colors hover:border-[#111111] cursor-pointer"
                      >
                        Reset to Default
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Right Column: Existing Products List with Delete */}
              <div className="border border-[#111111]/10 bg-white p-6 sm:p-7 lg:col-span-7">
                <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-[#111111]/10 pb-4">
                  <div>
                    <h2 className="font-display text-2xl font-normal text-[#111111]">
                      Existing Products
                    </h2>
                    <p className="mt-1 text-sm text-[#635E58]">
                      Remove sample pieces or manage items currently shown in your catalog.
                    </p>
                  </div>
                  <span className="text-sm text-[#635E58] tabular-nums">
                    {products.length} {products.length === 1 ? 'item' : 'items'}
                  </span>
                </div>

                {products.length === 0 ? (
                  <div className="py-14 text-center">
                    <p className="text-sm text-[#635E58]">
                      Your store catalog is empty. Add a new clothing item using the form on the
                      left.
                    </p>
                    <button
                      type="button"
                      onClick={() => setProducts(INITIAL_PRODUCTS)}
                      className="mt-4 border border-[#111111]/25 px-4 py-2 text-xs font-medium text-[#111111] transition-colors hover:border-[#111111] cursor-pointer"
                    >
                      Restore 4 Sample Items
                    </button>
                  </div>
                ) : (
                  <ul className="divide-y divide-[#111111]/10">
                    {products.map((product) => (
                      <li
                        key={product.id}
                        className="flex items-center justify-between gap-4 py-4"
                      >
                        <div className="flex items-center gap-4 min-w-0">
                          <div className="h-20 w-16 shrink-0 overflow-hidden bg-[#F2EDE6]">
                            <SafeImage
                              src={product.image}
                              alt={product.name}
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs uppercase tracking-[0.1em] text-[#756F68]">
                              {product.category}
                            </p>
                            <p className="mt-0.5 truncate text-sm sm:text-base font-medium text-[#111111]">
                              {product.name}
                            </p>
                            <p className="mt-0.5 text-sm text-[#635E58] tabular-nums">
                              {formatPrice(product.price)}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(product.id)}
                          aria-label={`Delete ${product.name}`}
                          className="inline-flex items-center gap-1.5 border border-[#111111]/15 px-3.5 py-2 text-xs font-medium text-[#111111] transition-colors hover:border-red-700 hover:bg-red-700 hover:text-white shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]"
                        >
                          <Trash2 className="h-3.5 w-3.5 stroke-[1.75]" aria-hidden="true" />
                          <span>Delete</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-[#111111]/10 bg-[#FAF8F5]">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-5 py-8 sm:flex-row sm:items-center sm:px-8 lg:px-10">
          <div className="flex items-center gap-3 text-xs text-[#635E58]">
            <span className="font-display text-sm tracking-[0.14em] uppercase text-[#111111]">
              MEDRA COLLECTION
            </span>
            <span aria-hidden="true">·</span>
            <span>Curated Apparel</span>
          </div>
          <div className="flex items-center gap-6 text-xs text-[#635E58]">
            <button
              type="button"
              onClick={() => {
                setViewMode('storefront');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="hover:text-[#111111] transition-colors cursor-pointer"
            >
              Storefront
            </button>
            <button
              type="button"
              onClick={() => {
                setViewMode('admin');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="hover:text-[#111111] transition-colors cursor-pointer"
            >
              Admin / Upload Photos
            </button>
          </div>
        </div>
      </footer>

      {/* Shopping Cart Drawer */}
      {isCartOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cart-drawer-title"
        >
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/45 transition-opacity"
            onClick={() => setIsCartOpen(false)}
            aria-hidden="true"
          />

          {/* Drawer Panel */}
          <div className="relative z-10 flex h-full w-full max-w-md flex-col bg-[#FAF8F5] text-[#111111] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#111111]/10 px-6 py-5">
              <h2 id="cart-drawer-title" className="font-display text-2xl font-normal">
                Shopping Bag ({cartItemCount})
              </h2>
              <button
                type="button"
                onClick={() => setIsCartOpen(false)}
                aria-label="Close shopping bag"
                className="p-2 text-[#635E58] transition-colors hover:text-[#111111] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]"
              >
                <X className="h-5 w-5 stroke-[1.5]" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-6">
              {orderConfirmation ? (
                <div className="flex h-full flex-col items-center justify-center py-10 text-center">
                  <div className="flex h-12 w-12 items-center justify-center border border-[#111111] bg-[#111111] text-[#FAF8F5]">
                    <Check className="h-6 w-6 stroke-[1.75]" aria-hidden="true" />
                  </div>
                  <p className="mt-5 text-xs tracking-[0.18em] uppercase text-[#635E58]">
                    Order Confirmed
                  </p>
                  <h3 className="mt-2 font-display text-3xl font-normal text-[#111111]">
                    Thank you for your order
                  </h3>
                  <p className="mt-3 max-w-xs text-sm leading-relaxed text-[#635E58]">
                    Order <span className="font-medium text-[#111111]">{orderConfirmation.orderNumber}</span>{' '}
                    ({orderConfirmation.itemCount}{' '}
                    {orderConfirmation.itemCount === 1 ? 'piece' : 'pieces'},{' '}
                    <span className="tabular-nums">{formatPrice(orderConfirmation.total)}</span>) has
                    been received and is being prepared.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setOrderConfirmation(null);
                      setIsCartOpen(false);
                    }}
                    className="mt-8 bg-[#111111] px-7 py-3 text-sm font-medium tracking-wide text-[#FAF8F5] transition-colors hover:bg-[#2C2A27] cursor-pointer"
                  >
                    Continue Shopping
                  </button>
                </div>
              ) : cart.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center py-10 text-center">
                  <ShoppingBag className="h-8 w-8 text-[#8E8880] stroke-[1.25]" aria-hidden="true" />
                  <p className="mt-4 font-display text-2xl text-[#111111]">Your bag is empty</p>
                  <p className="mt-1.5 text-sm text-[#635E58]">
                    Select a size on any piece to add it to your bag.
                  </p>
                  <button
                    type="button"
                    onClick={() => setIsCartOpen(false)}
                    className="mt-6 border border-[#111111] px-6 py-2.5 text-sm font-medium text-[#111111] transition-colors hover:bg-[#111111] hover:text-[#FAF8F5] cursor-pointer"
                  >
                    Explore Collection
                  </button>
                </div>
              ) : (
                <ul className="divide-y divide-[#111111]/10">
                  {cart.map((entry) => (
                    <li
                      key={`${entry.product.id}-${entry.size}`}
                      className="flex gap-4 py-5 first:pt-0"
                    >
                      <div className="h-24 w-20 shrink-0 overflow-hidden bg-[#EFEAE2]">
                        <SafeImage
                          src={entry.product.image}
                          alt={entry.product.name}
                          className="h-full w-full object-cover"
                        />
                      </div>

                      <div className="flex flex-1 flex-col justify-between min-w-0">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="text-sm font-medium leading-snug text-[#111111]">
                              {entry.product.name}
                            </h3>
                            <button
                              type="button"
                              onClick={() => handleRemoveFromCart(entry.product.id, entry.size)}
                              aria-label={`Remove ${entry.product.name} size ${entry.size}`}
                              className="text-xs text-[#756F68] hover:text-[#111111] shrink-0 cursor-pointer"
                            >
                              Remove
                            </button>
                          </div>
                          <p className="mt-1 text-xs text-[#635E58]">
                            Size {entry.size} ·{' '}
                            <span className="tabular-nums">{formatPrice(entry.product.price)}</span>
                          </p>
                        </div>

                        <div className="mt-3 flex items-center justify-between">
                          <div className="inline-flex items-center border border-[#111111]/20 bg-white">
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateCartQuantity(entry.product.id, entry.size, -1)
                              }
                              aria-label="Decrease quantity"
                              className="p-1.5 text-[#111111] hover:bg-[#FAF8F5] cursor-pointer"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="px-3 text-xs font-medium tabular-nums">
                              {entry.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateCartQuantity(entry.product.id, entry.size, 1)
                              }
                              aria-label="Increase quantity"
                              className="p-1.5 text-[#111111] hover:bg-[#FAF8F5] cursor-pointer"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <p className="text-sm font-medium text-[#111111] tabular-nums">
                            {formatPrice(entry.product.price * entry.quantity)}
                          </p>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {cart.length > 0 && !orderConfirmation && (
              <div className="border-t border-[#111111]/10 bg-white px-6 py-5">
                <div className="flex items-center justify-between text-base">
                  <span className="text-[#635E58]">Total</span>
                  <span className="font-medium text-[#111111] tabular-nums">
                    {formatPrice(cartTotal)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handlePlaceOrder}
                  className="mt-4 w-full bg-[#111111] px-6 py-3.5 text-sm font-medium tracking-wide text-[#FAF8F5] transition-colors hover:bg-[#2C2A27] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]"
                >
                  Place Order
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
