'use client';
import { useParams, useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import OrderForm from '../../OrderFormClient';

export default function EditOrderPage() {
  const { id } = useParams();
  const router = useRouter();
  const [orderId, setOrderId] = useState(null);

  useEffect(() => {
    if (id) setOrderId(id);
  }, [id]);

  if (!orderId) return null;

  return <OrderForm order={{ id: orderId }} mode="edit" />;
}
