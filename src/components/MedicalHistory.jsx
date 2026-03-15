import React, { useEffect, useState } from 'react';
import { db } from '../firebase';
import { collection, addDoc, getDocs, query, orderBy, serverTimestamp, deleteDoc, doc } from 'firebase/firestore';
import SugarLevelAnalysis from './SugarLevelAnalysis';

export default function MedicalHistory({ user }) {
  const [reports, setReports] = useState([]);
  const [file, setFile] = useState(null);
  const [note, setNote] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('reports'); // 'reports' or 'analysis'

  useEffect(() => {
    if (!user) return;
    console.log('MedicalHistory: user uid =', user.uid);
    loadReports();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  async function loadReports() {
    try {
      console.log('Loading reports for uid:', user.uid);
      const col = collection(db, 'profiles', user.uid, 'medical_reports');
      const q = query(col, orderBy('createdAt', 'desc'));
      const snap = await getDocs(q);
      const items = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setReports(items);
    } catch (err) {
      console.error('loadReports error:', err);
      if (err.message.includes('Missing or insufficient permissions')) {
        setError('Permission denied. Please update Firestore rules to allow access to profiles/{uid}/medical_reports.');
      } else {
        setError('Failed to load reports: ' + err.message);
      }
    }
  }

  const handleFileChange = (e) => {
    const f = e.target.files[0];
    if (!f) return;

    // Firestore has 1MB doc limit. Base64 adds ~33% overhead, so limit to 750KB
    const maxBytes = 750 * 1024; // 750KB
    if (f.size > maxBytes) {
      setError(`File too large (${(f.size / 1024).toFixed(0)}KB). Max 750KB. Try compressing the PDF or use a smaller image.`);
      setFile(null);
      return;
    }
    
    setFile(f);
    setError(null);
  };

  const handleUpload = async () => {
    if (!user) return setError('You must be logged in');
    if (!file) return setError('Please choose a file');

    console.log('Upload starting for uid:', user.uid, 'file:', file.name);
    setUploading(true);
    setError(null);

    try {
      const reader = new FileReader();
      reader.onload = async (evt) => {
        try {
          const base64Data = evt.target.result;
          console.log('File converted to base64, saving to Firestore');

          const col = collection(db, 'profiles', user.uid, 'medical_reports');
          await addDoc(col, {
            fileName: file.name,
            fileType: file.type,
            size: file.size,
            data: base64Data, // base64 encoded file
            note: note || '',
            createdAt: serverTimestamp(),
          });

          console.log('Report saved to Firestore');
          setFile(null);
          setNote('');
          await loadReports();
        } catch (err) {
          console.error('Save to Firestore failed:', err);
          if (err.message.includes('Missing or insufficient permissions')) {
            setError('Permission denied. Update Firestore rules for profiles/{uid}/medical_reports.');
          } else {
            setError('Save failed: ' + err.message);
          }
        } finally {
          setUploading(false);
        }
      };
      reader.onerror = () => {
        setError('Failed to read file');
        setUploading(false);
      };
      reader.readAsDataURL(file);
    } catch (err) {
      console.error('Upload error:', err);
      setError('Upload failed: ' + err.message);
      setUploading(false);
    }
  };

  const handleDelete = async (report) => {
    if (!confirm('Delete this report?')) return;
    try {
      const d = doc(db, 'profiles', user.uid, 'medical_reports', report.id);
      await deleteDoc(d);
      await loadReports();
    } catch (err) {
      console.error('delete metadata', err);
      setError('Failed to delete report: ' + err.message);
    }
  };

  const handleDownload = (report) => {
    if (!report.data) {
      alert('No file data found');
      return;
    }
    const link = document.createElement('a');
    link.href = report.data;
    link.download = report.fileName;
    link.click();
  };

  if (!user) return <div>Please log in to view medical history.</div>;

  const tabButtonStyle = (isActive) => ({
    padding: '12px 24px',
    fontSize: '14px',
    fontWeight: 'bold',
    border: 'none',
    cursor: 'pointer',
    backgroundColor: isActive ? '#059669' : '#e5e7eb',
    color: isActive ? '#fff' : '#374151',
    borderRadius: '8px',
    marginRight: '8px',
    transition: 'all 200ms',
  });

  return (
    <div style={{ maxWidth: 980, margin: '0 auto' }}>
      <h2 style={{ fontSize: 28, fontWeight: 800, color: '#111827', marginBottom: 8 }}>Medical History</h2>
      <p style={{ color: '#6b7280', marginBottom: 20 }}>Upload and manage your medical reports (PDFs, images, lab results). Max 750KB per file.</p>

      {/* Tab Buttons */}
      <div style={{ marginBottom: '24px', display: 'flex', gap: '8px' }}>
        <button
          onClick={() => setActiveTab('reports')}
          style={tabButtonStyle(activeTab === 'reports')}
        >
          📄 My Reports
        </button>
        <button
          onClick={() => setActiveTab('analysis')}
          style={tabButtonStyle(activeTab === 'analysis')}
        >
          📊 Sugar Level Analysis
        </button>
      </div>

      {/* Reports Tab */}
      {activeTab === 'reports' && (
        <div>
          {error && (
            <div style={{ background: '#fee2e2', color: '#991b1b', padding: 16, borderRadius: 8, marginBottom: 12, border: '1px solid #fecaca' }}>
              <div style={{ fontWeight: 700, marginBottom: 8 }}>{error}</div>
              {error.includes('Permission denied') && (
                <div style={{ fontSize: 13, marginTop: 8 }}>
                  <p style={{ margin: '0 0 8px 0' }}>✅ <strong>How to fix:</strong></p>
                  <ol style={{ margin: '0 0 12px 0', paddingLeft: 20 }}>
                <li>Go to <a href="https://console.firebase.google.com/project/ai-health-advisor-a375f/firestore/rules" target="_blank" rel="noreferrer" style={{ color: '#059669', textDecoration: 'underline' }}>Firestore Rules</a></li>
                <li>Replace all text with the rules below</li>
                <li>Click <strong>Publish</strong></li>
                <li>Refresh this page and try again</li>
              </ol>

              <details style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid #fecaca' }}>
                <summary style={{ cursor: 'pointer', fontWeight: 700 }}>📋 Click to see Firestore Rules code</summary>
                <pre style={{ background: '#1f2937', color: '#e5e7eb', padding: 12, borderRadius: 8, overflow: 'auto', fontSize: 12, marginTop: 8 }}>
{`rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /profiles/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
      match /{document=**} {
        allow read, write: if request.auth != null && request.auth.uid == userId;
      }
    }
  }
}`}
                </pre>
              </details>
            </div>
          )}
        </div>
      )}

      <div style={{ background: '#fff', padding: 20, borderRadius: 12, border: '1px solid #eef2f7', marginBottom: 20 }}>
        <label style={{ display: 'block', marginBottom: 8, fontWeight: 700 }}>Select file (max 750KB)</label>
        <input type="file" onChange={handleFileChange} />

        <label style={{ display: 'block', marginTop: 12, marginBottom: 8, fontWeight: 700 }}>Optional note</label>
        <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g., Blood test 2025-11" style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid #e6e9ef' }} />

        <div style={{ marginTop: 12 }}>
          <button onClick={handleUpload} disabled={uploading} style={{ background: '#059669', color: '#fff', padding: '8px 12px', borderRadius: 8, border: 'none', cursor: 'pointer', fontWeight: 700, opacity: uploading ? 0.6 : 1 }}>
            {uploading ? 'Uploading...' : 'Upload report'}
          </button>
        </div>
      </div>

      <div style={{ background: '#fff', padding: 20, borderRadius: 12, border: '1px solid #eef2f7' }}>
        <h3 style={{ marginTop: 0 }}>Your reports</h3>
        {reports.length === 0 && <p style={{ color: '#6b7280' }}>No reports uploaded yet.</p>}

        {reports.map(r => (
          <div key={r.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center', padding: 12, borderRadius: 8, border: '1px solid #f3f4f6', marginBottom: 10 }}>
            <div>
              <div style={{ fontWeight: 700 }}>{r.fileName}</div>
              <div style={{ color: '#6b7280', fontSize: 13 }}>{r.note}</div>
              <div style={{ color: '#9ca3af', fontSize: 12 }}>{r.createdAt?.toDate ? r.createdAt.toDate().toLocaleString() : ''}</div>
            </div>

            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={() => handleDownload(r)} style={{ background: '#e5e7eb', color: '#111827', padding: '6px 10px', borderRadius: 8, border: 'none', fontWeight: 700, cursor: 'pointer' }}>Download</button>
              <button onClick={() => handleDelete(r)} style={{ background: '#fee2e2', color: '#991b1b', padding: '6px 10px', borderRadius: 8, border: 'none', fontWeight: 700, cursor: 'pointer' }}>Delete</button>
            </div>
          </div>
        ))}
      </div>
        </div>
      )}

      {/* Analysis Tab */}
      {activeTab === 'analysis' && (
        <SugarLevelAnalysis user={user} />
      )}
    </div>
  );
}
