import { useContext } from 'react';

import { DealerCartContext } from '../context/DealerCartContext';

export function useDealerCart() {
  const context = useContext(DealerCartContext);
  if (!context) {
    throw new Error('useDealerCart must be used inside a DealerCartProvider.');
  }
  return context;
}
