import { useEffect, useMemo, useReducer } from 'react';
import { CartContext } from './cartContext.js';

const STORAGE_KEY = 'gamezone-cart-v2';

function loadCart() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function reducer(items, action) {
  switch (action.type) {
    case 'add': {
      const { item, qty } = action;
      if (items.some((i) => i.key === item.key)) {
        return items.map((i) =>
          i.key === item.key ? { ...i, qty: Math.min(i.maxStock, i.qty + qty) } : i
        );
      }
      return [...items, { ...item, qty: Math.min(item.maxStock, qty) }];
    }
    case 'setQty':
      return items.map((i) =>
        i.key === action.key
          ? { ...i, qty: Math.max(1, Math.min(i.maxStock, action.qty)) }
          : i
      );
    case 'remove':
      return items.filter((i) => i.key !== action.key);
    case 'clear':
      return [];
    default:
      return items;
  }
}

export default function CartProvider({ children }) {
  const [items, dispatch] = useReducer(reducer, null, loadCart);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      /* storage unavailable, cart still works for this visit */
    }
  }, [items]);

  const value = useMemo(
    () => ({
      items,
      count: items.reduce((n, i) => n + i.qty, 0),
      subtotal: items.reduce((sum, i) => sum + i.qty * i.priceEgp, 0),
      addItem(product, variant, qty = 1) {
        dispatch({
          type: 'add',
          qty,
          item: {
            key: `v${variant.id}`,
            productId: product.id,
            variantId: variant.id,
            slug: product.slug,
            name: product.name,
            variantName: product.variants.length > 1 ? variant.name : null,
            imageUrl: variant.imageUrl || product.imageUrl || '',
            priceEgp: variant.priceEgp,
            maxStock: variant.stock,
          },
        });
      },
      setQty: (key, qty) => dispatch({ type: 'setQty', key, qty }),
      removeItem: (key) => dispatch({ type: 'remove', key }),
      clear: () => dispatch({ type: 'clear' }),
    }),
    [items]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}