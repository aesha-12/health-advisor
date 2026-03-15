import React, { useState, useEffect } from 'react';
import { analyzeMeal } from '../geminiUtils';
import { db } from '../firebase';
import { collection, addDoc, getDocs, deleteDoc, doc, query, orderBy } from 'firebase/firestore';

export default function MealTracker({ user }) {
  const [image, setImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [mealData, setMealData] = useState(null);
  const [meals, setMeals] = useState([]);
  const [error, setError] = useState(null);

  // Load meals from Firestore on mount
  useEffect(() => {
    if (user) {
      loadMeals();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  async function loadMeals() {
    try {
      const mealCol = collection(db, 'profiles', user.uid, 'meals');
      const q = query(mealCol, orderBy('timestamp', 'desc'));
      const snapshot = await getDocs(q);
      console.log('Loaded meals:', snapshot.docs.length);
      const loadedMeals = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ...data,
          timestamp: data.timestamp?.toDate ? data.timestamp.toDate() : new Date(data.timestamp),
        };
      });
      console.log('Parsed meals:', loadedMeals);
      setMeals(loadedMeals);
      if (loadedMeals.length > 0) {
        setError(null);
      }
    } catch (err) {
      console.error('Failed to load meals:', err);
      if (err.code === 'permission-denied') {
        setError('❌ Permission denied: Check Firestore rules. Allowed subcollection: profiles/{uid}/meals');
      } else if (err.code === 'not-found') {
        console.log('Meals collection does not exist yet (first time setup)');
        setMeals([]);
      } else {
        setError(`Failed to load meal history: ${err.message}`);
      }
    }
  }

  const containerStyle = {
    padding: '32px',
    maxWidth: '1280px',
    margin: '0 auto',
  };

  const headerStyle = {
    marginBottom: '32px',
  };

  const titleStyle = {
    fontSize: '32px',
    fontWeight: 'bold',
    color: '#1f2937',
    margin: '0 0 8px 0',
  };

  const subtitleStyle = {
    color: '#6b7280',
    margin: 0,
  };

  const uploadSectionStyle = {
    backgroundColor: '#ffffff',
    padding: '32px',
    borderRadius: '16px',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
    border: '1px solid #f3f4f6',
    marginBottom: '32px',
  };

  const uploadAreaStyle = {
    border: '2px dashed #d1d5db',
    borderRadius: '12px',
    padding: '48px',
    textAlign: 'center',
    backgroundColor: '#f9fafb',
    cursor: 'pointer',
    transition: 'all 200ms',
    marginBottom: '24px',
  };

  const previewStyle = {
    maxWidth: '300px',
    maxHeight: '300px',
    borderRadius: '12px',
    marginBottom: '24px',
    boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
  };

  const buttonStyle = {
    backgroundColor: '#059669',
    color: '#ffffff',
    padding: '12px 24px',
    border: 'none',
    borderRadius: '8px',
    fontWeight: 'bold',
    cursor: 'pointer',
    transition: 'all 200ms',
    marginRight: '12px',
    marginBottom: '12px',
    fontSize: '14px',
  };

  const secondaryButtonStyle = {
    ...buttonStyle,
    backgroundColor: '#e5e7eb',
    color: '#374151',
  };

  const resultCardStyle = {
    backgroundColor: '#ffffff',
    padding: '24px',
    borderRadius: '16px',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
    border: '1px solid #f3f4f6',
    marginBottom: '24px',
  };

  const resultGridStyle = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '16px',
    marginBottom: '24px',
  };

  const resultItemStyle = {
    backgroundColor: '#f3f4f6',
    padding: '16px',
    borderRadius: '12px',
  };

  const labelStyle = {
    fontSize: '12px',
    fontWeight: 'bold',
    color: '#6b7280',
    textTransform: 'uppercase',
    marginBottom: '8px',
  };

  const valueStyle = {
    fontSize: '24px',
    fontWeight: 'bold',
    color: '#1f2937',
  };

  const mealsListStyle = {
    backgroundColor: '#ffffff',
    padding: '32px',
    borderRadius: '16px',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
    border: '1px solid #f3f4f6',
  };

  const mealItemStyle = {
    backgroundColor: '#f9fafb',
    padding: '16px',
    borderRadius: '12px',
    marginBottom: '12px',
    borderLeft: '4px solid #059669',
  };

  const errorStyle = {
    backgroundColor: '#fee2e2',
    color: '#dc2626',
    padding: '16px',
    borderRadius: '8px',
    marginBottom: '16px',
    border: '1px solid #fecaca',
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImage(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
      setError(null);
      setMealData(null);
    }
  };

  const handleAnalyze = async () => {
    if (!image) {
      setError('Please select an image first');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await analyzeMeal(image);
      setMealData(result);
    } catch (err) {
      setError(`Failed to analyze meal: ${err.message}`);
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddMeal = async () => {
    if (mealData && user) {
      try {
        const mealCol = collection(db, 'profiles', user.uid, 'meals');
        const docRef = await addDoc(mealCol, {
          ...mealData,
          timestamp: new Date(),
        });
        
        // Add to local state immediately
        setMeals([
          { id: docRef.id, ...mealData, timestamp: new Date() },
          ...meals,
        ]);
        
        setImage(null);
        setImagePreview(null);
        setMealData(null);
        setError(null); // Clear any previous errors
        console.log('Meal saved successfully to Firestore');
      } catch (err) {
        if (err.code === 'permission-denied') {
          setError('❌ Permission denied: Check Firestore rules allow profiles/{uid}/meals write access');
        } else {
          setError(`Failed to save meal: ${err.message}`);
        }
        console.error('Error saving meal:', err);
      }
    }
  };

  const handleClear = () => {
    setImage(null);
    setImagePreview(null);
    setMealData(null);
    setError(null);
  };

  const getRiskColor = (risk) => {
    const riskLower = risk?.toLowerCase() || '';
    if (riskLower.includes('low')) return '#10b981';
    if (riskLower.includes('medium')) return '#f59e0b';
    if (riskLower.includes('high')) return '#ef4444';
    return '#6b7280';
  };

  const handleDeleteMeal = async (mealId) => {
    try {
      await deleteDoc(doc(db, 'profiles', user.uid, 'meals', mealId));
      setMeals(meals.filter((m) => m.id !== mealId));
    } catch (err) {
      setError(`Failed to delete meal: ${err.message}`);
      console.error(err);
    }
  };

  return (
    <div style={containerStyle}>
      <header style={headerStyle}>
        <h2 style={titleStyle}>Meal Tracker</h2>
        <p style={subtitleStyle}>Upload a photo of your meal to analyze calories and health risk</p>
      </header>

      {/* Upload Section */}
      <div style={uploadSectionStyle}>
        <h3 style={{ fontSize: '20px', fontWeight: 'bold', color: '#1f2937', marginBottom: '24px' }}>Upload Meal Photo</h3>

        {error && <div style={errorStyle}>{error}</div>}

        {!imagePreview ? (
          <label style={uploadAreaStyle}>
            <div>
              <p style={{ fontSize: '32px', marginBottom: '12px' }}>📸</p>
              <p style={{ fontSize: '16px', fontWeight: 'bold', color: '#1f2937', margin: '0 0 8px 0' }}>
                Click to upload or drag and drop
              </p>
              <p style={{ fontSize: '14px', color: '#6b7280', margin: 0 }}>PNG, JPG, GIF up to 10MB</p>
            </div>
            <input
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              style={{ display: 'none' }}
            />
          </label>
        ) : (
          <div style={{ textAlign: 'center' }}>
            <img src={imagePreview} alt="Preview" style={previewStyle} />
            <p style={{ color: '#6b7280', marginBottom: '24px' }}>Image selected: {image?.name}</p>
          </div>
        )}

        {imagePreview && !mealData && (
          <div>
            <button
              onClick={handleAnalyze}
              disabled={loading}
              style={{
                ...buttonStyle,
                opacity: loading ? 0.6 : 1,
                cursor: loading ? 'not-allowed' : 'pointer',
              }}
            >
              {loading ? '🔄 Analyzing...' : '✨ Analyze Meal'}
            </button>
            <button onClick={handleClear} style={secondaryButtonStyle}>
              Clear
            </button>
          </div>
        )}

        {mealData && (
          <div>
            <div style={resultGridStyle}>
              <div style={resultItemStyle}>
                <div style={labelStyle}>Food Name</div>
                <div style={valueStyle}>{mealData.food_name}</div>
              </div>
              <div style={resultItemStyle}>
                <div style={labelStyle}>Calories</div>
                <div style={{ ...valueStyle, color: '#059669' }}>{mealData.calories} kcal</div>
              </div>
              <div style={resultItemStyle}>
                <div style={labelStyle}>Health Risk</div>
                <div style={{ ...valueStyle, color: getRiskColor(mealData.risk_level) }}>
                  {mealData.risk_level}
                </div>
              </div>
            </div>

            <div style={{ backgroundColor: '#f3f4f6', padding: '16px', borderRadius: '12px', marginBottom: '24px' }}>
              <p style={{ fontSize: '12px', fontWeight: 'bold', color: '#6b7280', textTransform: 'uppercase', marginBottom: '8px' }}>
                Health Advice
              </p>
              <p style={{ color: '#374151', margin: 0, lineHeight: '1.6' }}>{mealData.advice}</p>
            </div>

            <button onClick={handleAddMeal} style={buttonStyle}>
              ✅ Add to Today's Meals
            </button>
            <button onClick={handleClear} style={secondaryButtonStyle}>
              Try Another Photo
            </button>
          </div>
        )}
      </div>

      {/* Meals List */}
      {meals.length > 0 && (
        <div style={mealsListStyle}>
          <h3 style={{ fontSize: '20px', fontWeight: 'bold', color: '#1f2937', marginBottom: '24px' }}>
            📋 Your Meals ({meals.length})
          </h3>

          {meals.map((meal) => (
            <div key={meal.id} style={mealItemStyle}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '12px' }}>
                <div>
                  <h4 style={{ fontSize: '16px', fontWeight: 'bold', color: '#1f2937', margin: 0 }}>
                    {meal.food_name}
                  </h4>
                  <p style={{ fontSize: '12px', color: '#6b7280', margin: '4px 0 0 0' }}>
                    {meal.timestamp instanceof Date 
                      ? meal.timestamp.toLocaleString() 
                      : new Date(meal.timestamp).toLocaleString()}
                  </p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span
                    style={{
                      backgroundColor: getRiskColor(meal.risk_level),
                      color: '#ffffff',
                      padding: '4px 12px',
                      borderRadius: '20px',
                      fontSize: '12px',
                      fontWeight: 'bold',
                    }}
                  >
                    {meal.risk_level}
                  </span>
                  <button
                    onClick={() => handleDeleteMeal(meal.id)}
                    style={{
                      background: '#fee2e2',
                      color: '#dc2626',
                      border: 'none',
                      padding: '6px 12px',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      fontSize: '12px',
                      fontWeight: 'bold',
                    }}
                  >
                    Delete
                  </button>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <p style={{ fontSize: '12px', color: '#6b7280', margin: 0 }}>Calories</p>
                  <p style={{ fontSize: '18px', fontWeight: 'bold', color: '#059669', margin: 0 }}>
                    {meal.calories} kcal
                  </p>
                </div>
                <div>
                  <p style={{ fontSize: '12px', color: '#6b7280', margin: 0 }}>Advice</p>
                  <p style={{ fontSize: '13px', color: '#374151', margin: 0 }}>{meal.advice}</p>
                </div>
              </div>
            </div>
          ))}

          <div style={{ marginTop: '24px', padding: '16px', backgroundColor: '#d1fae5', borderRadius: '12px', border: '1px solid #a7f3d0' }}>
            <p style={{ fontSize: '14px', fontWeight: 'bold', color: '#059669', margin: 0 }}>
              Total Calories Today: {meals.reduce((sum, meal) => sum + meal.calories, 0)} kcal
            </p>
          </div>
        </div>
      )}

      {meals.length === 0 && !imagePreview && (
        <div style={{...uploadSectionStyle, textAlign: 'center', padding: '64px 32px'}}>
          <p style={{ fontSize: '32px', marginBottom: '16px' }}>🍽️</p>
          <p style={{ fontSize: '16px', color: '#6b7280' }}>No meals tracked yet. Upload a photo to get started!</p>
        </div>
      )}
    </div>
  );
}
