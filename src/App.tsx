import { lazy, Suspense, type ReactElement } from 'react';
import {
  createHashRouter,
  createRoutesFromElements,
  Outlet,
  Route,
  RouterProvider,
  useMatch,
} from 'react-router-dom';
import Footer from './components/Footer';
import Layout from './components/Layout';
import Navbar from './components/Navbar';
import { ProtectedRoute } from './components/ProtectedRoute';
import SlowServerNotice from './components/SlowServerNotice';
import { AuthProvider } from './context/AuthContext';
import Login from './pages/Login';
import Register from './pages/Register';
import './styles/App.scss';

// Loaded on demand, so visitors of a shared CV do not download the editor.
const AtsAnalyzer = lazy(() => import('./pages/AtsAnalyzer'));
const CoffeePage = lazy(() => import('./pages/Coffee'));
const CVEditor = lazy(() => import('./pages/CVEditor'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const Home = lazy(() => import('./pages/Home'));
const PaymentResultPage = lazy(() => import('./pages/PaymentResult'));
const PremiumPage = lazy(() => import('./pages/Premium'));
const ProfilePage = lazy(() => import('./pages/Profile'));
const PublicCVPage = lazy(() => import('./pages/PublicCV'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));

const loading = <p className="page-loading" role="status">Cargando...</p>;

function RootLayout(): ReactElement {
  // The editor fills the screen, and its ads must not appear next to a donation
  const isEditor = useMatch('/cvs/:id') !== null;

  return (
    <Layout>
      <Navbar />
      <main className="app-main-content">
        <Suspense fallback={loading}>
          <Outlet />
        </Suspense>
      </main>
      {!isEditor && <Footer />}
      <SlowServerNotice />
    </Layout>
  );
}

// A data router is required to intercept navigation when there are unsaved changes.
const router = createHashRouter(
  createRoutesFromElements(
    <>
      <Route path="/p/:slug" element={<Suspense fallback={loading}><PublicCVPage /></Suspense>} />
      <Route element={<RootLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/recuperar" element={<ForgotPassword />} />
        <Route path="/restablecer" element={<ResetPassword />} />
        <Route path="/premium" element={<PremiumPage />} />
        <Route path="/pago" element={<PaymentResultPage />} />
        <Route path="/cafe" element={<CoffeePage />} />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/cvs"
          element={
            <ProtectedRoute allowGuest>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/cvs/:id"
          element={
            <ProtectedRoute allowGuest>
              <CVEditor />
            </ProtectedRoute>
          }
        />
        <Route
          path="/ats"
          element={
            <ProtectedRoute allowGuest>
              <AtsAnalyzer />
            </ProtectedRoute>
          }
        />
      </Route>
    </>,
  ),
);

function App(): ReactElement {
  return (
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  );
}

export default App;
