import { createBrowserRouter } from 'react-router';
import Root from './components/Root';
import Home from './pages/Home';
import Search from './pages/Search';
import ProductDetail from './pages/ProductDetail';
import Categories from './pages/Categories';
import Dashboard from './pages/Dashboard';
import Alerts from './pages/Alerts';
import Profile from './pages/Profile';

export const router = createBrowserRouter([
  {
    path: '/',
    Component: Root,
    children: [
      { index: true, Component: Home },
      { path: 'buscar', Component: Search },
      { path: 'producto/:id', Component: ProductDetail },
      { path: 'categorias', Component: Categories },
      { path: 'dashboard', Component: Dashboard },
      { path: 'alertas', Component: Alerts },
      { path: 'perfil', Component: Profile },
    ],
  },
]);
