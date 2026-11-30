import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./AuthContext";
import AppLayout from "./components/AppLayout";
import AuthPage from "./pages/AuthPage";
import ChatPage from "./pages/ChatPage";
import DashboardPage from "./pages/DashboardPage";
import ProfilePage from "./pages/ProfilePage";

function Protected({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="screen-loading"><span className="loader" />Opening your study space...</div>;
  return user ? children : <Navigate to="/login" replace />;
}

function AuthRoute() {
  const { user, loading } = useAuth();
  if (loading) return <div className="screen-loading"><span className="loader" />Opening your study space...</div>;
  return user ? <Navigate to="/app" replace /> : <AuthPage />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<AuthRoute />} />
      <Route path="/register" element={<AuthRoute />} />
      <Route
        path="/app"
        element={
          <Protected>
            <AppLayout />
          </Protected>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="chat" element={<ChatPage />} />
        <Route path="chat/:conversationId" element={<ChatPage />} />
        <Route path="profile" element={<ProfilePage />} />
      </Route>
      <Route path="*" element={<Navigate to="/app" replace />} />
    </Routes>
  );
}
