import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { Toaster } from "sonner";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { NotificationsProvider } from "./components/Notifications/NotificationsContext";
import { FavouritesProvider } from "./context/FavouritesContext";
import { ThemeProvider } from "./context/ThemeProvider";

import Layout from "./components/layout/Layout";
import PropertyList from "./components/PropertyList/PropertyList";
import PropertyDetail from "./components/PropertyDetail/PropertyDetail";

import AgentDashboard from "./pages/agent";
import TenantDashboard from "./pages/tenant";
import AdminDashboard from "./pages/AdminDashboard";
import Login from "./features/auth/Login";
import Register from "./features/auth/Register";

import NotificationsPage from "./components/Notifications/NotificationsPage";
import ProfilePage from "./features/profile/ProfilePage";
import LandingPage from "./pages/LandingPage";
import SettingsPage from "./features/settings/SettingsPage";
import EditProperty from "./features/property/EditProperty";
import AddProperty from "./features/property/AddProperty";
import MyProperties from "./features/property/MyProperties";
import AssignmentDetail from "./pages/agent/AssignmentDetail";
import SavedHomesPage from "./pages/SavedHomesPage";
import ManageRent from "./pages/manage/ManageRent";
import AnalyticsPage from "./pages/analytics/AnalyticsPage";
import ManageRepairs from "./pages/manage/ManageRepairs";
import ManageViewings from "./pages/manage/ManageViewings";
import OnboardingPage from "./pages/onboarding/OnboardingPage";
import OnboardingApprovals from "./pages/AdminDashboard/OnboardingApprovals";
import NotFoundPage from "./pages/NotFoundPage";
import SafetyPage from "./pages/SafetyPage";
import ListingReports from "./pages/AdminDashboard/ListingReports";

// ----- Route Guards -----
// While the session is being restored we render nothing rather than bouncing
// the person to the sign-in page.
const Gate = ({ children, roles }) => {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
};

const ProtectedRoute = ({ children }) => <Gate>{children}</Gate>;
// Landlords, agents and admins manage properties.
const AgentRoute = ({ children }) => <Gate roles={["landlord", "agent", "admin"]}>{children}</Gate>;
const AdminRoute = ({ children }) => <Gate roles={["admin"]}>{children}</Gate>;

function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <AuthProvider>
          <NotificationsProvider>
            <FavouritesProvider>
              {/* Global Toaster */}
              <Toaster position="top-right" richColors />

              <Routes>
                {/* Routes with Layout (sidebar + navbar) */}
                <Route element={<Layout />}>
                  <Route path="/" element={<PropertyList />} />
                  <Route path="/properties/:id" element={<PropertyDetail />} />
                  <Route path="/favourites" element={<SavedHomesPage />} />

                  <Route
                    path="/properties/:id/edit"
                    element={
                      <AgentRoute>
                        <EditProperty />
                      </AgentRoute>
                    }
                  />
                  <Route
                    path="/add"
                    element={
                      <AgentRoute>
                        <AddProperty />
                      </AgentRoute>
                    }
                  />
                  <Route
                    path="/agent-dashboard"
                    element={
                      <AgentRoute>
                        <AgentDashboard />
                      </AgentRoute>
                    }
                  />
                  <Route
                    path="/tenant-dashboard"
                    element={
                      <ProtectedRoute>
                        <TenantDashboard />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/my-properties"
                    element={
                      <AgentRoute>
                        <MyProperties />
                      </AgentRoute>
                    }
                  />
                  <Route
                    path="/admin"
                    element={
                      <AdminRoute>
                        <AdminDashboard />
                      </AdminRoute>
                    }
                  />
                  <Route path="/analytics" element={<AgentRoute><AnalyticsPage /></AgentRoute>} />
                  <Route path="/manage/rent" element={<AgentRoute><ManageRent /></AgentRoute>} />
                  <Route path="/manage/repairs" element={<AgentRoute><ManageRepairs /></AgentRoute>} />
                  <Route path="/manage/viewings" element={<AgentRoute><ManageViewings /></AgentRoute>} />
                  <Route path="/onboarding" element={<ProtectedRoute><OnboardingPage /></ProtectedRoute>} />
                  <Route path="/admin/onboarding" element={<AdminRoute><OnboardingApprovals /></AdminRoute>} />
                  <Route path="/admin/reports" element={<AdminRoute><ListingReports /></AdminRoute>} />
                  <Route path="/safety" element={<SafetyPage />} />
                  <Route
                    path="/notifications"
                    element={
                      <ProtectedRoute>
                        <NotificationsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/profile"
                    element={
                      <ProtectedRoute>
                        <ProfilePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/settings"
                    element={
                      <ProtectedRoute>
                        <SettingsPage />
                      </ProtectedRoute>
                    }
                  />
                </Route>

                <Route
                  path="/assignments/:id"
                  element={
                    <AgentRoute>
                      <AssignmentDetail />
                    </AgentRoute>
                  }
                />

                {/* Public routes without Layout (full-screen) */}
                <Route path="/landing" element={<LandingPage />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </FavouritesProvider>
          </NotificationsProvider>
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;