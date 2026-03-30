'use client';

import { use } from 'react';
import ProductFormClient from '../../ProductFormClient';

export default function EditProductPage({ params }) {
  const resolvedParams = use(params);
  return <ProductFormClient productId={resolvedParams.id} />;
}
