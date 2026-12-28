import { lazy, Suspense, type ReactElement } from 'react';
import {
  createHashRouter,
  createRoutesFromElements,
  Outlet,
  Route,
  RouterProvider,
} from 'react-router-dom';
import Layout from './components/Layout';
import Navbar from './components/Navbar';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import Login from './pages/Login';
import Register from './pages/Register';
import './styles/App.scss';

// Loaded on demand, so visitors of a shared CV do not download the editor.
const AtsAnalyzer = lazy(() => import('./pages/AtsAnalyzer'));
const CVEditor = lazy(() => import('./pages/CVEditor'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Home = lazy(() => import('./pages/Home'));
const ProfilePage = lazy(() => import('./pages/Profile'));
const PublicCVPage = lazy(() => import('./pages/PublicCV'));

const loading = <p className="page-loading" role="status">Cargando...</p>;

function RootLayout(): ReactElement {
  return (
    <Layout>
      <Navbar />
      <main className="app-main-content">
        <Suspense fallback={loading}>
          <Outlet />
        </Suspense>
      </main>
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
