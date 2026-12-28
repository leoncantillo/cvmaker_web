import type { ReactElement } from 'react';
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
import AtsAnalyzer from './pages/AtsAnalyzer';
import CVEditor from './pages/CVEditor';
import Dashboard from './pages/Dashboard';
import Home from './pages/Home';
import Login from './pages/Login';
import ProfilePage from './pages/Profile';
import PublicCVPage from './pages/PublicCV';
import Register from './pages/Register';
import './styles/App.scss';

function RootLayout(): ReactElement {
  return (
    <Layout>
      <Navbar />
      <main className="app-main-content">
        <Outlet />
      </main>
    </Layout>
  );
}

// A data router is required to intercept navigation when there are unsaved changes.
const router = createHashRouter(
  createRoutesFromElements(
    <>
      <Route path="/p/:slug" element={<PublicCVPage />} />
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
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/cvs/:id"
          element={
            <ProtectedRoute>
              <CVEditor />
            </ProtectedRoute>
          }
        />
        <Route
          path="/ats"
          element={
            <ProtectedRoute>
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
