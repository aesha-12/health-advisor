import React, { useEffect, useState } from 'react';
import { db } from '../firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';

export default function Profile({ user }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const [profile, setProfile] = useState({
    displayName: '',
    age: '',
    heightCm: '',
    weightKg: '',
    dietaryPreferences: '',
    targetCalories: '',
  });

  useEffect(() => {
    if (!user) return;
    const loadProfile = async () => {
      setLoading(true);
      try {
        const ref = doc(db, 'profiles', user.uid);
        const snap = await getDoc(ref);
        if (snap.exists()) {
          const data = snap.data();
          setProfile({
            displayName: data.displayName || '',
            age: data.age || '',
            heightCm: data.heightCm || '',
            weightKg: data.weightKg || '',
            dietaryPreferences: data.dietaryPreferences || '',
            targetCalories: data.targetCalories || '',
          });
        }
      } catch (err) {
        setError('Failed to load profile: ' + err.message);
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, [user]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setProfile((p) => ({ ...p, [name]: value }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!user) return setError('No user logged in');
    setSaving(true);
    setError(null);
    setSuccess(null);

    // basic validation
    if (profile.displayName.trim() === '') {
      setError('Please provide a name');
      setSaving(false);
      return;
    }

    try {
      const ref = doc(db, 'profiles', user.uid);
      await setDoc(ref, {
        displayName: profile.displayName,
        age: profile.age || null,
        heightCm: profile.heightCm || null,
        weightKg: profile.weightKg || null,
        dietaryPreferences: profile.dietaryPreferences || '',
        targetCalories: profile.targetCalories || null,
        updatedAt: new Date(),
      }, { merge: true });

      setSuccess('Profile saved');
    } catch (err) {
      setError('Failed to save profile: ' + err.message);
    } finally {
      setSaving(false);
      setTimeout(() => setSuccess(null), 3000);
    }
  };

  return (
    <div style={{ maxWidth: 760, margin: '0 auto' }}>
      <h2 style={{ fontSize: 28, fontWeight: '700', color: '#111827', marginBottom: 12 }}>My Profile</h2>
      <p style={{ color: '#6b7280', marginBottom: 20 }}>Update your personal info to improve recommendations.</p>

      {loading ? (
        <p>Loading profile...</p>
      ) : (
        <form onSubmit={handleSave} style={{ background: '#fff', padding: 24, borderRadius: 12, boxShadow: '0 1px 3px rgba(0,0,0,0.1)', border: '1px solid #eef2f7' }}>
          {error && <div style={{ background: '#fee2e2', color: '#991b1b', padding: 10, borderRadius: 8, marginBottom: 12 }}>{error}</div>}
          {success && <div style={{ background: '#d1fae5', color: '#065f46', padding: 10, borderRadius: 8, marginBottom: 12 }}>{success}</div>}

          <label style={{ display: 'block', marginBottom: 8, fontWeight: 600 }}>Full name</label>
          <input name="displayName" value={profile.displayName} onChange={handleChange} style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid #e6e9ef', marginBottom: 12 }} />

          <div style={{ display: 'flex', gap: 12, marginBottom: 12 }}>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', marginBottom: 8, fontWeight: 600 }}>Age</label>
              <input name="age" type="number" value={profile.age} onChange={handleChange} style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid #e6e9ef' }} />
            </div>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', marginBottom: 8, fontWeight: 600 }}>Height (cm)</label>
              <input name="heightCm" type="number" value={profile.heightCm} onChange={handleChange} style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid #e6e9ef' }} />
            </div>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', marginBottom: 8, fontWeight: 600 }}>Weight (kg)</label>
              <input name="weightKg" type="number" value={profile.weightKg} onChange={handleChange} style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid #e6e9ef' }} />
            </div>
          </div>

          <label style={{ display: 'block', marginBottom: 8, fontWeight: 600 }}>Dietary preferences</label>
          <input name="dietaryPreferences" value={profile.dietaryPreferences} onChange={handleChange} placeholder="e.g., vegetarian, low-carb" style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid #e6e9ef', marginBottom: 12 }} />

          <label style={{ display: 'block', marginBottom: 8, fontWeight: 600 }}>Target calories (daily)</label>
          <input name="targetCalories" type="number" value={profile.targetCalories} onChange={handleChange} style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid #e6e9ef', marginBottom: 16 }} />

          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <button type="submit" disabled={saving} style={{ background: '#059669', color: '#fff', padding: '10px 16px', borderRadius: 8, border: 'none', fontWeight: 700, cursor: 'pointer' }}>{saving ? 'Saving...' : 'Save profile'}</button>
            <button type="button" onClick={() => {
              setProfile({ displayName: '', age: '', heightCm: '', weightKg: '', dietaryPreferences: '', targetCalories: '' });
            }} style={{ background: '#e5e7eb', color: '#374151', padding: '10px 12px', borderRadius: 8, border: 'none', fontWeight: 700, cursor: 'pointer' }}>Reset</button>
          </div>
        </form>
      )}
    </div>
  );
}
