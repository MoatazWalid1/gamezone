import { useEffect, useState } from 'react';
import { getAllProducts } from './products.js';

export function useProducts() {
  const [state, setState] = useState({ products: [], loading: true, error: null });

  useEffect(() => {
    let active = true;
    getAllProducts()
      .then((products) => {
        if (active) setState({ products, loading: false, error: null });
      })
      .catch((error) => {
        if (active) setState({ products: [], loading: false, error });
      });
    return () => {
      active = false;
    };
  }, []);

  return state;
}