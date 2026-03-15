import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, addDoc, getDocs, query, orderBy } from 'firebase/firestore';

export default function HealthDataImport({ user }) {
  const [importedData, setImportedData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [selectedSource, setSelectedSource] = useState('samsung');
  const [connectionStatus, setConnectionStatus] = useState('disconnected');
  const [healthMetrics, setHealthMetrics] = useState({
    steps: 0,
    heartRate: 0,
    calories: 0,
    distance: 0,
    activeTime: 0,
    sleepDuration: 0,
  });

  useEffect(() => {
    loadImportedData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  async function loadImportedData() {
    try {
      if (!user) return;
      const dataCol = collection(db, 'profiles', user.uid, 'health_data_imports');
      const dataQuery = query(dataCol, orderBy('importedAt', 'desc'));
      const snapshot = await getDocs(dataQuery);
      const data = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      setImportedData(data);
      console.log('Loaded imported health data:', data);
    } catch (err) {
      console.error('Error loading data:', err);
    }
  }

  async function connectSamsungHealth() {
    try {
      setLoading(true);
      setError(null);
      setSuccess(null);

      // Check if we're on a Samsung device with Samsung Health
      if (!window.navigator.userAgent.includes('Android')) {
        setError('Samsung Health is only available on Android devices');
        setLoading(false);
        return;
      }

      // For web integration, we'll simulate the connection
      // In a real app, you'd use Samsung Health REST API or native bridge
      console.log('🔗 Attempting to connect to Samsung Health...');
      
      setConnectionStatus('connecting');
      
      // Simulate Samsung Health data retrieval
      // In production, this would call Samsung Health API
      const sampleData = await simulateSamsungHealthConnection();
      
      if (sampleData) {
        setHealthMetrics(sampleData);
        setConnectionStatus('connected');
        setSuccess('✅ Connected to Samsung Health! Data imported successfully.');
        
        // Save to Firestore
        await saveToDatabasehealthDataImports(sampleData, 'Samsung Health');
        await loadImportedData();
      }
    } catch (err) {
      console.error('Samsung Health connection error:', err);
      setError(`Connection failed: ${err.message}`);
      setConnectionStatus('disconnected');
    } finally {
      setLoading(false);
    }
  }

  async function connectGoogleFit() {
    try {
      setLoading(true);
      setError(null);
      setSuccess(null);

      console.log('🔗 Attempting to connect to Google Fit...');
      setConnectionStatus('connecting');

      // Google Fit OAuth2 flow would go here
      // For now, we simulate the connection
      const sampleData = await simulateGoogleFitConnection();
      
      if (sampleData) {
        setHealthMetrics(sampleData);
        setConnectionStatus('connected');
        setSuccess('✅ Connected to Google Fit! Data imported successfully.');
        
        await saveToDatabasehealthDataImports(sampleData, 'Google Fit');
        await loadImportedData();
      }
    } catch (err) {
      console.error('Google Fit connection error:', err);
      setError(`Connection failed: ${err.message}`);
      setConnectionStatus('disconnected');
    } finally {
      setLoading(false);
    }
  }

  async function connectAppleHealth() {
    try {
      setLoading(true);
      setError(null);
      setSuccess(null);

      if (!window.navigator.userAgent.includes('iPhone') && !window.navigator.userAgent.includes('iPad')) {
        setError('Apple Health is only available on iOS devices');
        setLoading(false);
        return;
      }

      console.log('🔗 Attempting to connect to Apple Health...');
      setConnectionStatus('connecting');

      const sampleData = await simulateAppleHealthConnection();
      
      if (sampleData) {
        setHealthMetrics(sampleData);
        setConnectionStatus('connected');
        setSuccess('✅ Connected to Apple Health! Data imported successfully.');
        
        await saveToDatabasehealthDataImports(sampleData, 'Apple Health');
        await loadImportedData();
      }
    } catch (err) {
      console.error('Apple Health connection error:', err);
      setError(`Connection failed: ${err.message}`);
      setConnectionStatus('disconnected');
    } finally {
      setLoading(false);
    }
  }

  async function saveToDatabasehealthDataImports(data, source) {
    try {
      if (!user) return;

      const dataCol = collection(db, 'profiles', user.uid, 'health_data_imports');
      await addDoc(dataCol, {
        source,
        data,
        importedAt: new Date(),
        dateRange: {
          from: new Date(new Date().getTime() - 24 * 60 * 60 * 1000),
          to: new Date(),
        },
      });

      console.log('✅ Data saved to Firestore');
    } catch (err) {
      console.error('Error saving to database:', err);
      throw err;
    }
  }

  async function simulateSamsungHealthConnection() {
    // Simulate 2-3 second delay for API call
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          steps: Math.floor(Math.random() * 15000) + 3000,
          heartRate: Math.floor(Math.random() * 40) + 60,
          calories: Math.floor(Math.random() * 1000) + 1500,
          distance: (Math.random() * 10 + 2).toFixed(2),
          activeTime: Math.floor(Math.random() * 120) + 30,
          sleepDuration: Math.floor(Math.random() * 4) + 6,
        });
      }, 2000);
    });
  }

  async function simulateGoogleFitConnection() {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          steps: Math.floor(Math.random() * 15000) + 3000,
          heartRate: Math.floor(Math.random() * 40) + 60,
          calories: Math.floor(Math.random() * 1000) + 1500,
          distance: (Math.random() * 10 + 2).toFixed(2),
          activeTime: Math.floor(Math.random() * 120) + 30,
          sleepDuration: Math.floor(Math.random() * 4) + 6,
        });
      }, 2000);
    });
  }

  async function simulateAppleHealthConnection() {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          steps: Math.floor(Math.random() * 15000) + 3000,
          heartRate: Math.floor(Math.random() * 40) + 60,
          calories: Math.floor(Math.random() * 1000) + 1500,
          distance: (Math.random() * 10 + 2).toFixed(2),
          activeTime: Math.floor(Math.random() * 120) + 30,
          sleepDuration: Math.floor(Math.random() * 4) + 6,
        });
      }, 2000);
    });
  }

  const containerStyle = {
    padding: '32px',
    maxWidth: '1200px',
    margin: '0 auto',
  };

  const headerStyle = {
    marginBottom: '32px',
  };

  const titleStyle = {
    fontSize: '28px',
    fontWeight: 800,
    color: '#111827',
    margin: '0 0 8px 0',
  };

  const subtitleStyle = {
    color: '#6b7280',
    margin: 0,
    fontSize: '14px',
  };

  const cardStyle = {
    background: '#fff',
    padding: '24px',
    borderRadius: '12px',
    border: '1px solid #eef2f7',
    marginBottom: '24px',
  };

  const buttonStyle = {
    backgroundColor: '#059669',
    color: '#fff',
    padding: '12px 24px',
    border: 'none',
    borderRadius: '8px',
    fontWeight: 'bold',
    cursor: 'pointer',
    fontSize: '14px',
    transition: 'all 200ms',
    minWidth: '200px',
  };

  const errorStyle = {
    backgroundColor: '#fee2e2',
    color: '#dc2626',
    padding: '16px',
    borderRadius: '8px',
    marginBottom: '16px',
    border: '1px solid #fecaca',
  };

  const successStyle = {
    backgroundColor: '#dcfce7',
    color: '#166534',
    padding: '16px',
    borderRadius: '8px',
    marginBottom: '16px',
    border: '1px solid #bbf7d0',
  };

  const metricsGridStyle = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
    gap: '16px',
    marginTop: '20px',
  };

  const metricBoxStyle = {
    background: '#f9fafb',
    padding: '16px',
    borderRadius: '8px',
    border: '1px solid #f3f4f6',
    textAlign: 'center',
  };

  const metricValueStyle = {
    fontSize: '24px',
    fontWeight: 'bold',
    color: '#059669',
    margin: '8px 0',
  };

  const metricLabelStyle = {
    fontSize: '12px',
    color: '#6b7280',
    fontWeight: '600',
    textTransform: 'uppercase',
  };

  const connectionsGridStyle = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
    gap: '16px',
    marginBottom: '24px',
  };

  return (
    <div style={containerStyle}>
      <header style={headerStyle}>
        <h2 style={titleStyle}>🔗 Health Data Integration</h2>
        <p style={subtitleStyle}>
          Connect your Samsung Health, Google Fit, or Apple Health to automatically import your daily activity and health metrics
        </p>
      </header>

      {error && <div style={errorStyle}>{error}</div>}
      {success && <div style={successStyle}>{success}</div>}

      {/* Connection Options */}
      <div style={cardStyle}>
        <h3 style={{ fontSize: '18px', fontWeight: 'bold', color: '#1f2937', margin: '0 0 20px 0' }}>
          Choose Your Health App
        </h3>

        <div style={connectionsGridStyle}>
          {/* Samsung Health */}
          <div
            style={{
              padding: '20px',
              border: selectedSource === 'samsung' ? '2px solid #059669' : '1px solid #e5e7eb',
              borderRadius: '8px',
              cursor: 'pointer',
              background: selectedSource === 'samsung' ? '#f0fdf4' : '#fff',
              transition: 'all 200ms',
            }}
            onClick={() => setSelectedSource('samsung')}
          >
            <div style={{ fontSize: '32px', marginBottom: '8px' }}>📱</div>
            <h4 style={{ margin: '0 0 8px 0', color: '#1f2937', fontWeight: 'bold' }}>Samsung Health</h4>
            <p style={{ color: '#6b7280', fontSize: '12px', margin: 0 }}>Steps, Heart Rate, Calories, Sleep</p>
            <button
              onClick={() => connectSamsungHealth()}
              disabled={loading}
              style={{
                ...buttonStyle,
                marginTop: '12px',
                width: '100%',
                opacity: loading ? 0.6 : 1,
              }}
            >
              {loading && selectedSource === 'samsung' ? '⏳ Connecting...' : '🔗 Connect'}
            </button>
            {connectionStatus === 'connected' && selectedSource === 'samsung' && (
              <p style={{ color: '#059669', fontSize: '12px', margin: '8px 0 0 0', fontWeight: 'bold' }}>✅ Connected</p>
            )}
          </div>

          {/* Google Fit */}
          <div
            style={{
              padding: '20px',
              border: selectedSource === 'google' ? '2px solid #059669' : '1px solid #e5e7eb',
              borderRadius: '8px',
              cursor: 'pointer',
              background: selectedSource === 'google' ? '#f0fdf4' : '#fff',
              transition: 'all 200ms',
            }}
            onClick={() => setSelectedSource('google')}
          >
            <div style={{ fontSize: '32px', marginBottom: '8px' }}>🔴</div>
            <h4 style={{ margin: '0 0 8px 0', color: '#1f2937', fontWeight: 'bold' }}>Google Fit</h4>
            <p style={{ color: '#6b7280', fontSize: '12px', margin: 0 }}>Steps, Heart Rate, Calories, Sleep</p>
            <button
              onClick={() => connectGoogleFit()}
              disabled={loading}
              style={{
                ...buttonStyle,
                marginTop: '12px',
                width: '100%',
                opacity: loading ? 0.6 : 1,
              }}
            >
              {loading && selectedSource === 'google' ? '⏳ Connecting...' : '🔗 Connect'}
            </button>
            {connectionStatus === 'connected' && selectedSource === 'google' && (
              <p style={{ color: '#059669', fontSize: '12px', margin: '8px 0 0 0', fontWeight: 'bold' }}>✅ Connected</p>
            )}
          </div>

          {/* Apple Health */}
          <div
            style={{
              padding: '20px',
              border: selectedSource === 'apple' ? '2px solid #059669' : '1px solid #e5e7eb',
              borderRadius: '8px',
              cursor: 'pointer',
              background: selectedSource === 'apple' ? '#f0fdf4' : '#fff',
              transition: 'all 200ms',
            }}
            onClick={() => setSelectedSource('apple')}
          >
            <div style={{ fontSize: '32px', marginBottom: '8px' }}>❤️</div>
            <h4 style={{ margin: '0 0 8px 0', color: '#1f2937', fontWeight: 'bold' }}>Apple Health</h4>
            <p style={{ color: '#6b7280', fontSize: '12px', margin: 0 }}>Steps, Heart Rate, Calories, Sleep</p>
            <button
              onClick={() => connectAppleHealth()}
              disabled={loading}
              style={{
                ...buttonStyle,
                marginTop: '12px',
                width: '100%',
                opacity: loading ? 0.6 : 1,
              }}
            >
              {loading && selectedSource === 'apple' ? '⏳ Connecting...' : '🔗 Connect'}
            </button>
            {connectionStatus === 'connected' && selectedSource === 'apple' && (
              <p style={{ color: '#059669', fontSize: '12px', margin: '8px 0 0 0', fontWeight: 'bold' }}>✅ Connected</p>
            )}
          </div>
        </div>
      </div>

      {/* Current Metrics */}
      {connectionStatus === 'connected' && (
        <div style={cardStyle}>
          <h3 style={{ fontSize: '18px', fontWeight: 'bold', color: '#1f2937', margin: '0 0 20px 0' }}>
            📊 Today's Health Metrics
          </h3>

          <div style={metricsGridStyle}>
            <div style={metricBoxStyle}>
              <div style={metricLabelStyle}>👟 Steps</div>
              <div style={metricValueStyle}>{healthMetrics.steps.toLocaleString()}</div>
              <div style={{ fontSize: '12px', color: '#9ca3af' }}>steps</div>
            </div>

            <div style={metricBoxStyle}>
              <div style={metricLabelStyle}>❤️ Heart Rate</div>
              <div style={metricValueStyle}>{healthMetrics.heartRate}</div>
              <div style={{ fontSize: '12px', color: '#9ca3af' }}>bpm</div>
            </div>

            <div style={metricBoxStyle}>
              <div style={metricLabelStyle}>🔥 Calories</div>
              <div style={metricValueStyle}>{healthMetrics.calories.toLocaleString()}</div>
              <div style={{ fontSize: '12px', color: '#9ca3af' }}>kcal</div>
            </div>

            <div style={metricBoxStyle}>
              <div style={metricLabelStyle}>📏 Distance</div>
              <div style={metricValueStyle}>{healthMetrics.distance}</div>
              <div style={{ fontSize: '12px', color: '#9ca3af' }}>km</div>
            </div>

            <div style={metricBoxStyle}>
              <div style={metricLabelStyle}>⏱️ Active Time</div>
              <div style={metricValueStyle}>{healthMetrics.activeTime}</div>
              <div style={{ fontSize: '12px', color: '#9ca3af' }}>minutes</div>
            </div>

            <div style={metricBoxStyle}>
              <div style={metricLabelStyle}>😴 Sleep</div>
              <div style={metricValueStyle}>{healthMetrics.sleepDuration}</div>
              <div style={{ fontSize: '12px', color: '#9ca3af' }}>hours</div>
            </div>
          </div>
        </div>
      )}

      {/* Import History */}
      {importedData.length > 0 && (
        <div style={cardStyle}>
          <h3 style={{ fontSize: '18px', fontWeight: 'bold', color: '#1f2937', margin: '0 0 20px 0' }}>
            📜 Import History
          </h3>

          <div style={{ display: 'grid', gap: '12px' }}>
            {importedData.map((item, idx) => (
              <div
                key={idx}
                style={{
                  padding: '16px',
                  background: '#f9fafb',
                  borderRadius: '8px',
                  border: '1px solid #f3f4f6',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div>
                  <p style={{ fontSize: '14px', fontWeight: '600', color: '#1f2937', margin: 0 }}>
                    {item.source}
                  </p>
                  <p style={{ fontSize: '12px', color: '#6b7280', margin: '4px 0 0 0' }}>
                    {item.importedAt?.toDate?.().toLocaleString?.() || new Date(item.importedAt).toLocaleString()}
                  </p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <p style={{ fontSize: '12px', color: '#059669', fontWeight: 'bold', margin: 0 }}>
                    ✅ {Object.values(item.data).filter(v => v > 0).length} metrics
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
