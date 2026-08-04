import { Outlet } from 'react-router';
import Navbar from './Navbar';

export default function Root() {
  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#F5F0E8' }}>
      <Navbar />
      <Outlet />
    </div>
  );
}
