import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { SaveBar } from './components/SaveBar';
import { SideMenu } from './components/SideMenu';
import { Toast } from './components/Toast';
import { LoadPlanning } from './pages/LoadPlanning';
import { OrderPage } from './pages/OrderPage';
import { Orders } from './pages/Orders';
import { Overview } from './pages/Overview';
import { Planning } from './pages/Planning';
import { PlanningForm } from './pages/PlanningForm';
import { Plannings } from './pages/Plannings';
import { Products } from './pages/Products';
import { Reports } from './pages/Reports';
import { RouteDetail } from './pages/RouteDetail';
import { SettingsPage } from './pages/SettingsPage';
import { Vehicles } from './pages/Vehicles';
import { OperationProvider } from './state/OperationProvider';

const AppLayout = () => (
  <div className="app">
    <SideMenu />
    <Outlet />
    <Toast />
  </div>
);

/** Pages without a map. The map pages place the save bar inside their own panel. */
const PageLayout = () => (
  <main className="page">
    <Outlet />
    <SaveBar />
  </main>
);

export const App = () => (
  <OperationProvider>
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/planning" element={<Planning />} />
          <Route path="/routes/:routeId" element={<RouteDetail />} />
          <Route element={<PageLayout />}>
            <Route path="/overview" element={<Overview />} />
            <Route path="/orders" element={<Orders />} />
            <Route path="/orders/new" element={<OrderPage />} />
            <Route path="/orders/:orderNumber" element={<OrderPage />} />
            <Route path="/products" element={<Products />} />
            <Route path="/plannings" element={<Plannings />} />
            <Route path="/plannings/new" element={<PlanningForm />} />
            <Route path="/plannings/:planningId" element={<PlanningForm />} />
            <Route path="/load" element={<LoadPlanning />} />
            <Route path="/vehicles" element={<Vehicles />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/overview" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </OperationProvider>
);
