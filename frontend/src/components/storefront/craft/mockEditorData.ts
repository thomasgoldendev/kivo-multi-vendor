import type { StoreCard, StoreCategory } from "@/api/product.api";

export const MOCK_PRODUCTS: StoreCard[] = [
  {
    id: -1,
    name: "Classic Leather Bag",
    displayPrice: 89.99,
    salePrice: null,
    stock: 12,
    thumbnail: { url: "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=400&q=80" },
  },
  {
    id: -2,
    name: "Wireless Headphones",
    displayPrice: 149.0,
    salePrice: null,
    stock: 5,
    thumbnail: { url: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&q=80" },
  },
  {
    id: -3,
    name: "Minimalist Watch",
    displayPrice: 220.0,
    salePrice: null,
    stock: 8,
    thumbnail: { url: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400&q=80" },
  },
  {
    id: -4,
    name: "Linen Shirt",
    displayPrice: 45.5,
    salePrice: null,
    stock: 20,
    thumbnail: { url: "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=400&q=80" },
  },
  {
    id: -5,
    name: "Ceramic Mug",
    displayPrice: 18.0,
    salePrice: null,
    stock: 30,
    thumbnail: { url: "https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=400&q=80" },
  },
  {
    id: -6,
    name: "Scented Candle",
    displayPrice: 24.99,
    salePrice: null,
    stock: 15,
    thumbnail: { url: "https://images.unsplash.com/photo-1603006905003-be475563bc59?w=400&q=80" },
  },
  {
    id: -7,
    name: "Sunglasses",
    displayPrice: 75.0,
    salePrice: null,
    stock: 10,
    thumbnail: { url: "https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=400&q=80" },
  },
  {
    id: -8,
    name: "Notebook Set",
    displayPrice: 32.0,
    salePrice: null,
    stock: 25,
    thumbnail: { url: "https://images.unsplash.com/photo-1531346878377-a5be20888e57?w=400&q=80" },
  },
];

export const MOCK_CATEGORIES: StoreCategory[] = [
  {
    id: -1,
    name: "Clothing",
    subcategories: [
      { id: -11, name: "Tops", count: 14 },
      { id: -12, name: "Bottoms", count: 9 },
    ],
  },
  {
    id: -2,
    name: "Accessories",
    subcategories: [
      { id: -21, name: "Bags", count: 7 },
      { id: -22, name: "Watches", count: 5 },
    ],
  },
  {
    id: -3,
    name: "Home & Living",
    subcategories: [
      { id: -31, name: "Decor", count: 11 },
      { id: -32, name: "Kitchen", count: 6 },
    ],
  },
];
