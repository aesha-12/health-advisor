import React from 'react';

export default function Sidebar({ activeTab, setActiveTab, user, onLogout }) {
  const sidebarStyle = {
    position: 'fixed',
    left: 0,
    top: 0,
    width: '256px',
    height: '100vh',
    backgroundColor: '#ffffff',
    boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
    display: 'flex',
    flexDirection: 'column',
    zIndex: 10,
  };

  const logoSectionStyle = {
    padding: '24px',
    borderBottom: '1px solid #f3f4f6',
  };

  const navStyle = {
    flex: 1,
    padding: '16px',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    marginTop: '8px',
  };

  const buttonBaseStyle = {
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '12px 16px',
    borderRadius: '12px',
    border: 'none',
    cursor: 'pointer',
    transition: 'all 200ms',
    fontWeight: '500',
    fontSize: '16px',
  };

  const getButtonStyle = (isActive) => ({
    ...buttonBaseStyle,
    backgroundColor: isActive ? '#d1fae5' : 'transparent',
    color: isActive ? '#059669' : '#6b7280',
  });

  const logoutButtonStyle = {
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    padding: '10px 16px',
    fontSize: '14px',
    fontWeight: '600',
    color: '#ef4444',
    backgroundColor: 'transparent',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    transition: 'all 200ms',
  };

  const logoutSectionStyle = {
    padding: '16px',
    borderTop: '1px solid #f3f4f6',
  };

  return (
    <aside style={sidebarStyle}>
      {/* Logo Section */}
      <div style={logoSectionStyle}>
        <h1 className="text-2xl font-extrabold text-emerald-600 tracking-tight">
  SwasthYA <span className="text-gray-800">AI</span>
</h1>
        <p style={{ fontSize: '12px', color: '#9ca3af', marginTop: '8px', fontWeight: '500', margin: '8px 0 0 0' }}>
          Logged in as: {user?.email?.split('@')[0] || 'User'}
        </p>
      </div>
      {/* Navigation Links */}
      <nav style={navStyle}>
        <button
          onClick={() => setActiveTab('dashboard')}
          style={getButtonStyle(activeTab === 'dashboard')}
          onMouseEnter={(e) => {
            if (activeTab !== 'dashboard') {
              e.target.style.backgroundColor = '#f3f4f6';
            }
          }}
          onMouseLeave={(e) => {
            if (activeTab !== 'dashboard') {
              e.target.style.backgroundColor = 'transparent';
            }
          }}
        >
          📊 Dashboard
        </button>

        <button
          onClick={() => setActiveTab('tracker')}
          style={getButtonStyle(activeTab === 'tracker')}
          onMouseEnter={(e) => {
            if (activeTab !== 'tracker') {
              e.target.style.backgroundColor = '#f3f4f6';
            }
          }}
          onMouseLeave={(e) => {
            if (activeTab !== 'tracker') {
              e.target.style.backgroundColor = 'transparent';
            }
          }}
        >
          🍎 Meal Tracker
        </button>

        <button
          onClick={() => setActiveTab('medical')}
          style={getButtonStyle(activeTab === 'medical')}
          onMouseEnter={(e) => {
            if (activeTab !== 'medical') {
              e.target.style.backgroundColor = '#f3f4f6';
            }
          }}
          onMouseLeave={(e) => {
            if (activeTab !== 'medical') {
              e.target.style.backgroundColor = 'transparent';
            }
          }}
        >
          🩺 Medical History
        </button>

        <button
          onClick={() => setActiveTab('profile')}
          style={getButtonStyle(activeTab === 'profile')}
          onMouseEnter={(e) => {
            if (activeTab !== 'profile') {
              e.target.style.backgroundColor = '#f3f4f6';
            }
          }}
          onMouseLeave={(e) => {
            if (activeTab !== 'profile') {
              e.target.style.backgroundColor = 'transparent';
            }
          }}
        >
          👤 My Profile
        </button>

        <button
          onClick={() => setActiveTab('analytics')}
          style={getButtonStyle(activeTab === 'analytics')}
          onMouseEnter={(e) => {
            if (activeTab !== 'analytics') {
              e.target.style.backgroundColor = '#f3f4f6';
            }
          }}
          onMouseLeave={(e) => {
            if (activeTab !== 'analytics') {
              e.target.style.backgroundColor = 'transparent';
            }
          }}
        >
          📈 Health Analytics
        </button>

        <button
          onClick={() => setActiveTab('health-import')}
          style={getButtonStyle(activeTab === 'health-import')}
          onMouseEnter={(e) => {
            if (activeTab !== 'health-import') {
              e.target.style.backgroundColor = '#f3f4f6';
            }
          }}
          onMouseLeave={(e) => {
            if (activeTab !== 'health-import') {
              e.target.style.backgroundColor = 'transparent';
            }
          }}
        >
          🔗 Health Import
        </button>
      </nav>

      {/* Logout Section */}
      <div style={logoutSectionStyle}>
        <button
          onClick={onLogout}
          style={logoutButtonStyle}
          onMouseEnter={(e) => {
            e.target.style.backgroundColor = '#fee2e2';
            e.target.style.color = '#dc2626';
          }}
          onMouseLeave={(e) => {
            e.target.style.backgroundColor = 'transparent';
            e.target.style.color = '#ef4444';
          }}
        >
          Sign Out
        </button>
      </div>
    </aside>
  );
}