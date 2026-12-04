import { Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { CreateRankPage } from './pages/CreateRankPage';
import { EditProfilePage } from './pages/EditProfilePage';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { MyRankingBuilderPage } from './pages/MyRankingBuilderPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { RankDetailPage } from './pages/RankDetailPage';
import { RegisterPage } from './pages/RegisterPage';
import { UserProfilePage } from './pages/UserProfilePage';

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/cadastro" element={<RegisterPage />} />
      <Route
        path="/criar-rank"
        element={
          <ProtectedRoute>
            <CreateRankPage />
          </ProtectedRoute>
        }
      />
      <Route path="/ranks/:rankId" element={<RankDetailPage />} />
      <Route path="/ranks/:categorySlug/:rankSlug" element={<RankDetailPage />} />
      <Route
        path="/ranks/:rankId/meu-ranking"
        element={
          <ProtectedRoute>
            <MyRankingBuilderPage />
          </ProtectedRoute>
        }
      />
      <Route path="/u/:username" element={<UserProfilePage />} />
      <Route
        path="/perfil/editar"
        element={
          <ProtectedRoute>
            <EditProfilePage />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
