import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, getDocs, query, orderBy, doc, getDoc } from 'firebase/firestore';

export default function Dashboard({ user, setActiveTab, refreshTrigger }) {
  const [meals, setMeals] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      loadData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, refreshTrigger]);

  async function loadData() {
    try {
      // Load profile
      const profileRef = doc(db, 'profiles', user.uid);
      const profileSnap = await getDoc(profileRef);
      if (profileSnap.exists()) {
        setProfile(profileSnap.data());
      }

      // Load meals
      const mealCol = collection(db, 'profiles', user.uid, 'meals');
      const q = query(mealCol, orderBy('timestamp', 'desc'));
      const snapshot = await getDocs(q);
      const mealsData = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ...data,
          timestamp: data.timestamp?.toDate ? data.timestamp.toDate() : new Date(data.timestamp),
        };
      });
      console.log('Dashboard loaded meals:', mealsData.length);
      setMeals(mealsData);
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setLoading(false);
    }
  }

  // Calculate today's calories
  const today = new Date();
  const todayMeals = meals.filter((m) => {
    const mealDate = m.timestamp instanceof Date ? m.timestamp : new Date(m.timestamp);
    const isSameDay = mealDate.toDateString() === today.toDateString();
    console.log('Meal:', m.food_name, 'Date:', mealDate.toDateString(), 'Today:', today.toDateString(), 'Match:', isSameDay);
    return isSameDay;
  });
  const totalCalories = todayMeals.reduce((sum, m) => sum + (m.calories || 0), 0);
  const targetCalories = profile?.targetCalories || 2000;
  const caloriesPercentage = Math.round((totalCalories / targetCalories) * 100);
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

  const gridStyle = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
    gap: '24px',
    marginBottom: '32px',
  };

  const cardStyle = {
    backgroundColor: '#ffffff',
    padding: '24px',
    borderRadius: '16px',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
    border: '1px solid #f3f4f6',
    transition: 'box-shadow 200ms',
    cursor: 'pointer',
  };

  const cardHeaderStyle = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '16px',
  };

  const cardTitleStyle = {
    color: '#6b7280',
    fontSize: '12px',
    fontWeight: 'bold',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
  };

  const badgeStyle = {
    padding: '8px',
    borderRadius: '9999px',
    fontSize: '12px',
    fontWeight: 'bold',
  };

  const emeraldBadgeStyle = {
    ...badgeStyle,
    backgroundColor: '#d1fae5',
    color: '#059669',
  };

  const blueBadgeStyle = {
    ...badgeStyle,
    backgroundColor: '#dbeafe',
    color: '#2563eb',
  };

  const purpleBadgeStyle = {
    ...badgeStyle,
    backgroundColor: '#e9d5ff',
    color: '#7c3aed',
  };

  const numberStyle = {
    fontSize: '36px',
    fontWeight: 'bold',
    color: '#059669',
    margin: '0 0 12px 0',
  };

  const smallNumberStyle = {
    fontSize: '18px',
    color: '#d1d5db',
    fontWeight: 'normal',
  };

  const recentActivityStyle = {
    backgroundColor: '#ffffff',
    padding: '32px',
    borderRadius: '16px',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
    border: '1px solid #f3f4f6',
  };

  const recentTitleStyle = {
    fontWeight: 'bold',
    fontSize: '20px',
    color: '#1f2937',
    marginBottom: '24px',
    margin: '0 0 24px 0',
  };

  const emptyStateStyle = {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '48px',
    textAlign: 'center',
    borderWidth: '2px',
    borderStyle: 'dashed',
    borderColor: '#f3f4f6',
    borderRadius: '12px',
    backgroundColor: '#f9fafb',
  };

  const emptyTextStyle = {
    color: '#9ca3af',
    fontWeight: '500',
    marginBottom: '8px',
  };

  const emptySubtextStyle = {
    fontSize: '12px',
    color: '#d1d5db',
  };

  return (
    <div style={containerStyle}>
      <header style={headerStyle}>
        <h2 style={titleStyle}>Welcome to SwasthYA AI</h2>
  <p style={subtitleStyle}>Here is your daily health overview.</p>
      </header>

      {/* Stats Grid */}
      <div style={gridStyle}>
        {/* Card 1: Calories */}
        <div
          style={cardStyle}
          onMouseEnter={(e) => (e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.1)')}
          onMouseLeave={(e) => (e.currentTarget.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.1)')}
        >
          <div style={cardHeaderStyle}>
            <h3 style={cardTitleStyle}>Calories Intake</h3>
            <span style={emeraldBadgeStyle}>Today</span>
          </div>
          <p style={numberStyle}>
            {totalCalories} <span style={smallNumberStyle}>/ {targetCalories}</span>
          </p>
          <p style={{ fontSize: '12px', color: '#6b7280', margin: '0', fontWeight: '500' }}>
            {caloriesPercentage}% of daily target
          </p>
        </div>

        {/* Card 2: Risk Level */}
        <div
          style={cardStyle}
          onMouseEnter={(e) => (e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.1)')}
          onMouseLeave={(e) => (e.currentTarget.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.1)')}
        >
          <div style={cardHeaderStyle}>
            <h3 style={cardTitleStyle}>Health Risk</h3>
            <span style={blueBadgeStyle}>Status</span>
          </div>
          <p style={{ ...numberStyle, color: '#1f2937' }}>
            {todayMeals.length > 0 
              ? (() => {
                  const avgRisk = todayMeals.reduce((sum, m) => {
                    const riskLevel = m.risk_level?.toLowerCase() || 'low';
                    return sum + (riskLevel.includes('high') ? 3 : riskLevel.includes('medium') ? 2 : 1);
                  }, 0) / todayMeals.length;
                  return avgRisk >= 2.5 ? 'High' : avgRisk >= 1.5 ? 'Medium' : 'Low';
                })()
              : 'N/A'}
          </p>
          <p style={{ fontSize: '12px', color: '#22c55e', margin: '0', fontWeight: '500' }}>
            {todayMeals.length === 0 ? 'No meals recorded' : 'Based on today\'s meals'}
          </p>
        </div>

        {/* Card 3: Meals */}
        <div
          style={cardStyle}
          onMouseEnter={(e) => (e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.1)')}
          onMouseLeave={(e) => (e.currentTarget.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.1)')}
        >
          <div style={cardHeaderStyle}>
            <h3 style={cardTitleStyle}>Meals Tracked</h3>
            <span style={purpleBadgeStyle}>Activity</span>
          </div>
          <p style={{ ...numberStyle, color: '#1f2937' }}>{todayMeals.length}</p>
          <p style={{ fontSize: '12px', color: '#6b7280', margin: '0', fontWeight: '500', cursor: 'pointer' }}
            onClick={() => setActiveTab('tracker')}
            onMouseEnter={(e) => e.target.style.color = '#059669'}
            onMouseLeave={(e) => e.target.style.color = '#6b7280'}
          >
            → Go to Meal Tracker
          </p>
        </div>
      </div>

      {/* Recent Activity Section */}
      <div style={recentActivityStyle}>
        <h3 style={recentTitleStyle}>📋 Recent Meals ({todayMeals.length})</h3>
        {todayMeals.length > 0 ? (
          <div>
            {todayMeals.map((meal) => (
              <div
                key={meal.id}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr auto auto',
                  alignItems: 'center',
                  gap: '20px',
                  paddingBottom: '16px',
                  borderBottom: '1px solid #f3f4f6',
                  marginBottom: '16px',
                }}
              >
                <div>
                  <h4 style={{ fontSize: '16px', fontWeight: 'bold', color: '#1f2937', margin: 0 }}>
                    {meal.food_name}
                  </h4>
                  <p style={{ fontSize: '12px', color: '#6b7280', margin: '4px 0 0 0' }}>
                    {meal.timestamp instanceof Date
                      ? meal.timestamp.toLocaleTimeString()
                      : new Date(meal.timestamp).toLocaleTimeString()}
                  </p>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <p style={{ fontSize: '14px', fontWeight: 'bold', color: '#059669', margin: 0 }}>
                    {meal.calories} kcal
                  </p>
                </div>
                <span
                  style={{
                    padding: '6px 12px',
                    borderRadius: '20px',
                    fontSize: '12px',
                    fontWeight: 'bold',
                    backgroundColor:
                      meal.risk_level?.toLowerCase().includes('high')
                        ? '#fee2e2'
                        : meal.risk_level?.toLowerCase().includes('medium')
                        ? '#fef3c7'
                        : '#d1fae5',
                    color:
                      meal.risk_level?.toLowerCase().includes('high')
                        ? '#dc2626'
                        : meal.risk_level?.toLowerCase().includes('medium')
                        ? '#b45309'
                        : '#059669',
                  }}
                >
                  {meal.risk_level}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div style={emptyStateStyle}>
            <p style={emptyTextStyle}>No meals recorded yet today</p>
            <p style={emptySubtextStyle}>Head to the Meal Tracker to add one!</p>
            <button
              onClick={() => setActiveTab('tracker')}
              style={{
                marginTop: '16px',
                backgroundColor: '#059669',
                color: '#ffffff',
                padding: '10px 24px',
                border: 'none',
                borderRadius: '8px',
                fontWeight: 'bold',
                cursor: 'pointer',
              }}
            >
              Open Meal Tracker
            </button>
          </div>
        )}
      </div>
    </div>
  );
}