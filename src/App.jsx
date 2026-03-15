import { useState } from 'react';
import { auth } from './firebase';
import { signInWithEmailAndPassword, signOut } from 'firebase/auth';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import MealTracker from './components/MealTracker';
import Profile from './components/Profile';
import MedicalHistory from './components/MedicalHistory';
import HealthAnalytics from './components/HealthAnalytics';
import HealthDataImport from './components/HealthDataImport';

function App() {
  const [user, setUser] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [activeTab, setActiveTab] = useState('dashboard');
  const [refreshDashboard, setRefreshDashboard] = useState(0); 

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const userCred = await signInWithEmailAndPassword(auth, email, password);
      setUser(userCred.user);
    } catch (error) {
      alert("Login Failed: " + error.message);
    }
  };

  const handleLogout = () => {
    signOut(auth);
    setUser(null);
  };

  // Refresh dashboard when switching tabs
  const handleSetActiveTab = (tab) => {
    setActiveTab(tab);
    if (tab === 'dashboard') {
      setRefreshDashboard(prev => prev + 1);
    }
  };

  // --- LOGIN SCREEN ---
  if (!user) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#f1f5f9' }}>
        <div style={{ backgroundColor: '#ffffff', padding: '40px', borderRadius: '16px', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)', width: '384px', border: '1px solid #f3f4f6' }}>
          <div style={{ textAlign: 'center', marginBottom: '32px' }}>
           <h1 style={{ fontSize: '30px', fontWeight: 800, color: '#059669', margin: 0 }}>
  SwasthYA <span style={{ color: '#374151' }}>AI</span>
</h1>
            <p style={{ color: '#9ca3af', fontSize: '14px', marginTop: '8px' }}>Sign in to your account</p>
          </div>
          
          <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 'bold', color: '#4b5563', textTransform: 'uppercase', marginBottom: '8px' }}>Email Address</label>
              <input 
                type="email" 
                style={{ width: '100%', padding: '12px', backgroundColor: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: '8px', fontSize: '14px', outline: 'none', transition: 'all 200ms' }}
                onChange={e => setEmail(e.target.value)} 
                placeholder="Enter your email"
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 'bold', color: '#4b5563', textTransform: 'uppercase', marginBottom: '8px' }}>Password</label>
              <input 
                type="password" 
                style={{ width: '100%', padding: '12px', backgroundColor: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: '8px', fontSize: '14px', outline: 'none', transition: 'all 200ms' }}
                onChange={e => setPassword(e.target.value)}
                placeholder="Enter your password"
              />
            </div>
            <button 
              type="submit" 
              style={{ width: '100%', backgroundColor: '#059669', color: '#ffffff', padding: '14px', borderRadius: '8px', border: 'none', fontWeight: 'bold', fontSize: '16px', cursor: 'pointer', transition: 'all 200ms', boxShadow: '0 10px 15px -3px rgba(5, 150, 105, 0.2)' }}
              onMouseEnter={(e) => { e.target.style.backgroundColor = '#047857'; }}
              onMouseLeave={(e) => { e.target.style.backgroundColor = '#059669'; }}
            >
              Sign In
            </button>
          </form>
        </div>
      </div>
    );
  }

  // --- DASHBOARD LAYOUT ---
  return (
    <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: '#dbeafe', fontFamily: 'sans-serif' }}>
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={handleSetActiveTab} 
        user={user} 
        onLogout={handleLogout} 
      />

      {/* Main Content Area */}
      <div style={{ flex: 1, marginLeft: '256px', padding: '32px', backgroundColor: '#dbeafe', minHeight: '100vh', overflow: 'auto' }}>
        {activeTab === 'dashboard' && <Dashboard user={user} setActiveTab={handleSetActiveTab} refreshTrigger={refreshDashboard} />}
        
        {activeTab === 'profile' && (
          <Profile user={user} />
        )}

        {activeTab === 'tracker' && (
          <MealTracker user={user} />
        )}

        {activeTab === 'medical' && (
          <MedicalHistory user={user} />
        )}

        {activeTab === 'analytics' && (
          <HealthAnalytics user={user} />
        )}

        {activeTab === 'health-import' && (
          <HealthDataImport user={user} />
        )}
      </div>
    </div>
  );
}

export default App;