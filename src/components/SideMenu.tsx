import { Boxes, CalendarRange, ChartColumn, LayoutDashboard, Package, Route, Settings, Sprout, Truck } from 'lucide-react';
import { NavLink, useLocation } from 'react-router-dom';

const PLANNING_PATH = '/planning';

const ITEMS = [
  { path: '/overview', label: 'Visão geral', Icon: LayoutDashboard },
  { path: '/orders', label: 'Pedidos', Icon: Package },
  { path: '/products', label: 'Produtos', Icon: Sprout },
  { path: '/plannings', label: 'Planejamentos', Icon: CalendarRange },
  { path: '/load', label: 'Cubagem', Icon: Boxes },
  { path: PLANNING_PATH, label: 'Roteirização', Icon: Route },
  { path: '/vehicles', label: 'Veículos', Icon: Truck },
  { path: '/reports', label: 'Relatórios', Icon: ChartColumn },
  { path: '/settings', label: 'Configurações', Icon: Settings },
];

const Logo = () => (
  <svg className="menu__logo" width="30" height="30" viewBox="0 0 30 30" fill="none" role="img" aria-label="Routeback">
    <path d="M7 25V5h9a6 6 0 0 1 0 12H7" stroke="#fff" strokeWidth="3" />
    <path d="M14 17l9 8" stroke="#5b8def" strokeWidth="3" />
    <rect x="4.5" y="22.5" width="5" height="5" fill="#5b8def" />
  </svg>
);

export function SideMenu() {
  // Route details belong to route planning, even with a different URL.
  const isOnRouteDetail = useLocation().pathname.startsWith('/routes/');
  const getClassName = (path: string, isActive: boolean) =>
    isActive || (isOnRouteDetail && path === PLANNING_PATH) ? 'menu__item active' : 'menu__item';

  return (
    <nav className="menu" aria-label="Principal">
      <Logo />
      {ITEMS.map(({ path, label, Icon }) => (
        <NavLink key={path} to={path} aria-label={label} className={({ isActive }) => getClassName(path, isActive)}>
          <Icon size={20} />
          <span className="menu__tooltip">{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
