import { Navigate, Route, Routes } from 'react-router-dom';
import { NotFoundPage } from '@/features/order/NotFoundPage';
import { OrderPage } from '@/features/order/OrderPage';
import { Layout } from './Layout';

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Navigate to="/o/demo-853933" replace />} />
        <Route path="/o/:token" element={<OrderPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
