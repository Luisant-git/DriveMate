import React, { useState, useEffect } from 'react';
import Layout from './components/Layout';
import { User, UserRole } from './types';
import DriverPortal from './pages/driver/DriverPortal';
import CustomerPortal from './pages/customer/CustomerPortal';
import AdminPortal from './pages/admin/AdminPortal';
import LeadPortal from './pages/lead/LeadPortal';
import CustomerLogin from './components/auth/CustomerLogin';
import DriverLogin from './components/auth/DriverLogin';
import DriverRegister from './components/auth/DriverRegister';
import AdminLogin from './components/auth/AdminLogin';
import LeadLogin from './components/auth/LeadLogin';
import LeadRegister from './components/auth/LeadRegister';
import Toast from './components/Toast';
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { logout, getProfile } from './api/auth';
import { getLeadProfile } from './api/lead';
import LandingPage from './pages/LandingPage';
import TaxiService from './pages/TaxiService';
import AboutPage from './pages/AboutPage';
import SupportPage from './pages/SupportPage';
import DownloadAppPage from './pages/DownloadAppPage';
import PrivacyPage from './pages/privacy';
import TermsPage from './pages/terms';
import { LanguageProvider } from './context/LanguageContext';
import snpSplashLogo from './assets/snp-splash-logo.png';
import PublicHeader from './components/PublicHeader';
import PublicFooter from './components/PublicFooter';

const AuthLayout: React.FC<{
  children: React.ReactNode,
  wide?: boolean,
  backgroundImage?: string,
  activePage?: 'hire' | 'partner' | 'auth',
}> = ({
  children,
  wide,
  backgroundImage = '/assets/images/auth-bg.jpg',
  activePage = 'auth',
}) => {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen flex flex-col bg-[#0B192C]">
      <PublicHeader
        activePage={activePage}
        onGetStarted={() => navigate('/customer/login')}
        onDriverPartner={() => navigate('/driver/login')}
      />
      <main
        className="flex-grow flex flex-col items-center justify-center p-4 sm:p-6 py-10 relative overflow-hidden bg-[#0B192C] bg-cover bg-center"
        style={{ backgroundImage: `url("${backgroundImage}")` }}
      >
        {/* Subtle Dark Overlay for readability */}
        <div className="absolute inset-0 bg-[#0B192C]/20"></div>

        <div className={`w-full ${wide ? 'max-w-lg' : 'max-w-md'} relative z-10 transition-all duration-300`}>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white mb-6 sm:mb-8 tracking-tight text-center">SNP</h1>
          <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-2xl relative overflow-hidden min-h-[400px] flex flex-col">
            {children}
          </div>
        </div>
      </main>
      <PublicFooter onDriverPartner={() => navigate('/driver/login')} />
    </div>
  );
};


const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const checkSession = async () => {
      try {
        const hasAuthToken = !!localStorage.getItem('auth-token');
        const hasLeadToken = !!localStorage.getItem('leadToken');

        if (hasAuthToken) {
          const response = await getProfile();
          if (response.success && (response as any).user) {
            setCurrentUser((response as any).user);
          }
        } else if (hasLeadToken) {
          const response = await getLeadProfile();
          if (response.success && (response as any).user) {
            setCurrentUser((response as any).user);
          }
        }
      } catch (error) {
        console.log('No active session');
      } finally {
        setIsLoading(false);
      }
    };
    checkSession();
  }, []);

  const handleLogin = async (user: any) => {
    try {
      // After login, fetch the full profile to ensure all data is loaded
      const response = user.role === UserRole.LEAD ? await getLeadProfile() : await getProfile();
      if (response.success && (response as any).user) {
        setCurrentUser((response as any).user);
      } else {
        // Fallback to minimal user if profile fetch fails
        setCurrentUser(user);
      }
    } catch (error) {
      setCurrentUser(user);
    } finally {
      navigate('/portal'); // Navigate to the portal after profile is ready
    }
  };

  const handleLogout = async () => {
    const role = currentUser?.role;
    try {
      await logout();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setCurrentUser(null);

      // Navigate to respective login page after logout
      switch (role) {
        case UserRole.DRIVER:
          navigate('/driver/login');
          break;
        case UserRole.ADMIN:
          navigate('/admin/login');
          break;
        case UserRole.LEAD:
          navigate('/lead/login');
          break;
        case UserRole.CUSTOMER:
        default:
          navigate('/customer/login');
          break;
      }
    }
  };

  // Dev Switch Helper - removed mock store usage
  const handleDevSwitch = (role: UserRole) => {
    console.log('Dev switch not available - please login properly');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center px-6">
        <img
          src={snpSplashLogo}
          alt="SNP - Work is Worship"
          className="w-32 sm:w-40 md:w-44 h-auto object-contain mix-blend-multiply animate-pulse"
        />
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/" element={<LandingPage currentUser={currentUser} onGetStarted={() => navigate(currentUser ? '/portal' : '/customer/login')} onDriverPartner={() => navigate('/driver/login')} />} />
      <Route path="/taxi-service" element={<TaxiService currentUser={currentUser} onGetStarted={() => navigate(currentUser ? '/portal' : '/customer/login')} onDriverPartner={() => navigate('/driver/login')} />} />
      <Route path="/about" element={<AboutPage currentUser={currentUser} onGetStarted={() => navigate(currentUser ? '/portal' : '/customer/login')} onDriverPartner={() => navigate('/driver/login')} />} />
      <Route path="/support" element={<SupportPage currentUser={currentUser} onGetStarted={() => navigate(currentUser ? '/portal' : '/customer/login')} onDriverPartner={() => navigate('/driver/login')} />} />
      <Route path="/download-app" element={<DownloadAppPage currentUser={currentUser} onGetStarted={() => navigate(currentUser ? '/portal' : '/customer/login')} onDriverPartner={() => navigate('/driver/login')} />} />

      {/* Auth Routes */}
      <Route path="/login" element={<Navigate to="/customer/login" replace />} />
      <Route path="/customer/login" element={!currentUser ? <AuthLayout activePage="hire"><CustomerLogin onLogin={handleLogin} /></AuthLayout> : <Navigate to="/portal" />} />
      <Route path="/driver/login" element={!currentUser ? <AuthLayout activePage="partner" backgroundImage="/assets/images/driver-auth-bg.jpg"><DriverLogin onLogin={handleLogin} /></AuthLayout> : <Navigate to="/portal" />} />
      <Route path="/driver/register" element={!currentUser ? <AuthLayout activePage="partner" backgroundImage="/assets/images/driver-auth-bg.jpg"><DriverRegister /></AuthLayout> : <Navigate to="/portal" />} />
      <Route path="/lead/login" element={!currentUser ? <AuthLayout><LeadLogin onLogin={handleLogin} /></AuthLayout> : <Navigate to="/portal" />} />
      <Route path="/lead/register" element={!currentUser ? <AuthLayout><LeadRegister /></AuthLayout> : <Navigate to="/portal" />} />
      <Route path="/admin/login" element={!currentUser ? <AuthLayout><AdminLogin onLogin={handleLogin} /></AuthLayout> : <Navigate to="/portal" />} />
      <Route path="/privacy" element={<PrivacyPage />} />
      <Route path="/terms" element={<TermsPage />} />

      <Route path="/portal/*" element={
        currentUser ? (
          <Layout currentUser={currentUser} onLogout={handleLogout} onSwitchRole={handleDevSwitch}>
            {currentUser.role === UserRole.CUSTOMER && <CustomerPortal customer={currentUser as any} />}
            {currentUser.role === UserRole.DRIVER && <DriverPortal driver={currentUser as any} />}
            {currentUser.role === UserRole.LEAD && <LeadPortal lead={currentUser as any} onLogout={handleLogout} />}
            {currentUser.role === UserRole.ADMIN && <AdminPortal onLogout={handleLogout} />}
          </Layout>
        ) : (
          <Navigate to="/customer/login" />
        )
      } />
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
};

const AppWrapper: React.FC = () => (
  <Router>
    <LanguageProvider>
      <App />
      <Toast />
    </LanguageProvider>
  </Router>
);

export default AppWrapper;
