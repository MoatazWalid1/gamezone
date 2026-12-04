import { useEffect, useMemo, useReducer } from 'react';
import { CartContext } from './cartStore.js';

function reducer(state, action) {
  switch (action.type) {
    case 'ADD': {
      const p = action.product;
      const found = state.find((i) => i.id === p.id);
      if (found) {
        return state.map((i) => (i.id === p.id ? { ...i, quantity: i.quantity + 1 } : i));
      }
      return [...state, { id: p.id, name: p.name, slug: p.slug, priceEgp: p.priceEgp, quantity: 1 }];
    }
    case 'SET_QTY':
      return state.map((i) => (i.id === action.id ? { ...i, quantity: Math.max(1, action.quantity) } : i));
    case 'REMOVE':
      return state.filter((i) => i.id !== action.id);
    case 'CLEAR':
      return [];
    default:
      return state;
  }
}

function loadCart() {
  try {
    return JSON.parse(localStorage.getItem('cart')) || [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const [items, dispatch] = useReducer(reducer, [], loadCart);

  useEffect(() => {
    try {
      localStorage.setItem('cart', JSON.stringify(items));
    } catch {
      /* storage unavailable, ignore */
    }
  }, [items]);

  const value = useMemo(() => ({
    items,
    count: items.reduce((n, i) => n + i.quantity, 0),
    total: items.reduce((sum, i) => sum + i.priceEgp * i.quantity, 0),
    add: (product) => dispatch({ type: 'ADD', product }),
    setQty: (id, quantity) => dispatch({ type: 'SET_QTY', id, quantity }),
    remove: (id) => dispatch({ type: 'REMOVE', id }),
    clear: () => dispatch({ type: 'CLEAR' }),
  }), [items]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}