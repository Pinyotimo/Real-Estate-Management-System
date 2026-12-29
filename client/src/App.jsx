import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { lazy, Suspense } from "react";
import { Toaster } from "sonner";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { NotificationsProvider } from "./components/Notifications/NotificationsContext";
import { FavouritesProvider } from "./context/FavouritesContext";
import { ThemeProvider } from "./context/ThemeProvider";

import Layout from "./components/layout/Layout";
import PropertyList from "./components/PropertyList/PropertyList";



// Every page but the home page loads on first visit, so the home page
// downloads only what it needs.
const PropertyDetail = lazy(() => import("./components/PropertyDetail/PropertyDetail"));
const AgentDashboard = lazy(() => import("./pages/agent"));
const TenantDashboard = lazy(() => import("./pages/tenant"));
const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));
const Login = lazy(() => import("./features/auth/Login"));
const Register = lazy(() => import("./features/auth/Register"));
const NotificationsPage = lazy(() => import("./components/Notifications/NotificationsPage"));
const ProfilePage = lazy(() => import("./features/profile/ProfilePage"));
const LandingPage = lazy(() => import("./pages/LandingPage"));
const SettingsPage = lazy(() => import("./features/settings/SettingsPage"));
const EditProperty = lazy(() => import("./features/property/EditProperty"));
const AddProperty = lazy(() => import("./features/property/AddProperty"));
const MyProperties = lazy(() => import("./features/property/MyProperties"));
const AssignmentDetail = lazy(() => import("./pages/agent/AssignmentDetail"));
const SavedHomesPage = lazy(() => import("./pages/SavedHomesPage"));
const ManageRent = lazy(() => import("./pages/manage/ManageRent"));
const AnalyticsPage = lazy(() => import("./pages/analytics/AnalyticsPage"));
const ManageRepairs = lazy(() => import("./pages/manage/ManageRepairs"));
const ManageViewings = lazy(() => import("./pages/manage/ManageViewings"));
const OnboardingPage = lazy(() => import("./pages/onboarding/OnboardingPage"));
const OnboardingApprovals = lazy(() => import("./pages/AdminDashboard/OnboardingApprovals"));
const NotFoundPage = lazy(() => import("./pages/NotFoundPage"));
const SafetyPage = lazy(() => import("./pages/SafetyPage"));
const ListingReports = lazy(() => import("./pages/AdminDashboard/ListingReports"));

// Shown for the moment a page's code is downloading.
const PageLoading = () => (
  <div className="flex min-h-[50vh] items-center justify-center" role="status" aria-live="polite">
    <span className="h-8 w-8 animate-spin rounded-full border-2 border-border border-t-primary" />
    <span className="sr-only">Loading</span>
  </div>
);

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

              <Suspense fallback={<PageLoading />}>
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
              </Suspense>
            </FavouritesProvider>
          </NotificationsProvider>
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;