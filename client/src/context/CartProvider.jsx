import { useEffect, useMemo, useReducer } from 'react';
import { CartContext } from './cartContext.js';

const STORAGE_KEY = 'gamezone-cart';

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
      addItem(product, color = null, qty = 1, option = null) {
        dispatch({
          type: 'add',
          qty,
          item: {
            key: [product.id, color?.name, option?.name].filter(Boolean).join('-'),
            id: product.id,
            slug: product.slug,
            name: product.name,
            color: color ? color.name : null,
            option: option ? option.name : null,
            imageUrl: color?.imageUrl || product.imageUrl || '',
            priceEgp: option ? option.priceEgp : product.priceEgp,
            maxStock: option ? option.stock : color ? color.stock : product.stock,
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