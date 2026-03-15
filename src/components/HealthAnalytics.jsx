import React, { useEffect, useState } from 'react';
import { db } from '../firebase';
import { doc, getDoc, collection, getDocs, query, orderBy } from 'firebase/firestore';

export default function HealthAnalytics({ user }) {
  const [profile, setProfile] = useState(null);
  const [meals, setMeals] = useState([]);
  const [glucoseReports, setGlucoseReports] = useState([]);
  const [healthImports, setHealthImports] = useState([]);
  const [weeklyData, setWeeklyData] = useState([]);
  const [monthlyData, setMonthlyData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!user) return;
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  async function loadData() {
    try {
      setLoading(true);

      // Load profile
      const profileRef = doc(db, 'profiles', user.uid);
      const profileSnap = await getDoc(profileRef);
      const profileData = profileSnap.exists() ? profileSnap.data() : {};
      setProfile(profileData);

      // Load meals
      const mealCol = collection(db, 'profiles', user.uid, 'meals');
      const mealQuery = query(mealCol, orderBy('timestamp', 'desc'));
      const mealSnap = await getDocs(mealQuery);
      const mealData = mealSnap.docs.map(d => ({ id: d.id, ...d.data() }));
      setMeals(mealData);

      // Load glucose reports (medical reports with extracted glucose levels)
      const reportsCol = collection(db, 'profiles', user.uid, 'medical_reports');
      const reportsSnap = await getDocs(reportsCol);
      const reportsData = reportsSnap.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .filter(r => r.extractedSugarLevel); // Only reports with glucose data
      setGlucoseReports(reportsData);
      console.log('Loaded glucose reports:', reportsData);

      // Load health imports from Samsung Health, Google Fit, Apple Health
      const healthImportCol = collection(db, 'profiles', user.uid, 'health_data_imports');
      const healthImportSnap = await getDocs(healthImportCol);
      const healthImportData = healthImportSnap.docs.map(d => ({ id: d.id, ...d.data() }));
      setHealthImports(healthImportData);
      console.log('Loaded health imports:', healthImportData);

      // Calculate risk trends
      calculateRiskTrends(profileData, mealData, reportsData, healthImportData);
    } catch (err) {
      console.error('loadData error:', err);
      setError('Failed to load data: ' + err.message);
    } finally {
      setLoading(false);
    }
  }

  function calculateRiskTrends(profileData, mealData, reportsData, healthImportData) {
    // Calculate risk scores based on profile, meals, glucose reports & health imports
    const now = new Date();

    // Weekly data (7 days)
    const weekly = [];
    for (let i = 6; i >= 0; i--) {
      const day = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const dayStr = day.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      
      // Get meals for this day
      const dayMeals = mealData.filter(m => {
        const mealDate = m.timestamp?.toDate ? m.timestamp.toDate() : new Date(m.timestamp);
        return mealDate.toDateString() === day.toDateString();
      });

      // Get glucose reports close to this day
      const dayGlucose = reportsData.filter(r => {
        const reportDate = r.createdAt?.toDate ? r.createdAt.toDate() : new Date(r.createdAt);
        const dayDiff = Math.abs(reportDate.getTime() - day.getTime()) / (1000 * 60 * 60 * 24);
        return dayDiff <= 1; // Report from same day or day before
      });

      // Get health imports close to this day
      const dayHealthImports = healthImportData.filter(h => {
        const importDate = h.importedAt?.toDate ? h.importedAt.toDate() : new Date(h.importedAt);
        const dayDiff = Math.abs(importDate.getTime() - day.getTime()) / (1000 * 60 * 60 * 24);
        return dayDiff <= 1; // Import from same day or day before
      });

      const heartRisk = calculateHeartDiseaseRisk(profileData, dayMeals, dayGlucose, dayHealthImports);
      const diabetesRisk = calculateDiabetesRisk(profileData, dayMeals, dayGlucose, dayHealthImports);

      weekly.push({ day: dayStr, heartRisk, diabetesRisk });
    }

    // Monthly data (30 days, aggregated by week)
    const monthly = [];
    for (let week = 4; week >= 0; week--) {
      const weekStart = new Date(now.getTime() - (week + 1) * 7 * 24 * 60 * 60 * 1000);
      const weekEnd = new Date(now.getTime() - week * 7 * 24 * 60 * 60 * 1000);
      const weekStr = `Week ${5 - week}`;

      const weekMeals = mealData.filter(m => {
        const mealDate = m.timestamp?.toDate ? m.timestamp.toDate() : new Date(m.timestamp);
        return mealDate >= weekStart && mealDate <= weekEnd;
      });

      const weekGlucose = reportsData.filter(r => {
        const reportDate = r.createdAt?.toDate ? r.createdAt.toDate() : new Date(r.createdAt);
        return reportDate >= weekStart && reportDate <= weekEnd;
      });

      const weekHealthImports = healthImportData.filter(h => {
        const importDate = h.importedAt?.toDate ? h.importedAt.toDate() : new Date(h.importedAt);
        return importDate >= weekStart && importDate <= weekEnd;
      });

      const heartRisk = calculateHeartDiseaseRisk(profileData, weekMeals, weekGlucose, weekHealthImports);
      const diabetesRisk = calculateDiabetesRisk(profileData, weekMeals, weekGlucose, weekHealthImports);

      monthly.push({ week: weekStr, heartRisk, diabetesRisk });
    }

    setWeeklyData(weekly);
    setMonthlyData(monthly);
  }

  function calculateHeartDiseaseRisk(profileData, dayMeals, glucoseReports, healthImports) {
    let risk = 50; // baseline

    // Age factor (older = higher risk)
    if (profileData.age) {
      risk += Math.max(0, (profileData.age - 40) * 0.5);
    }

    // BMI factor
    if (profileData.weightKg && profileData.heightCm) {
      const bmi = (profileData.weightKg / ((profileData.heightCm / 100) ** 2)).toFixed(1);
      if (bmi > 25) risk += (bmi - 25) * 2;
      if (bmi < 18.5) risk -= 5;
    }

    // Glucose level factor (high glucose increases heart disease risk)
    if (glucoseReports.length > 0) {
      const avgGlucose = glucoseReports.reduce((sum, r) => sum + (r.extractedSugarLevel || 0), 0) / glucoseReports.length;
      // For every 10 mg/dL above 100, add 1 to risk
      if (avgGlucose > 100) {
        risk += (avgGlucose - 100) * 0.15;
      }
    }

    // Health import factors (activity/exercise reduces risk)
    if (healthImports.length > 0) {
      healthImports.forEach(h => {
        const data = h.data || {};
        
        // Steps: 10,000+ steps/day significantly reduces heart risk
        if (data.steps) {
          if (data.steps >= 10000) {
            risk -= 15; // Good activity level
          } else if (data.steps >= 5000) {
            risk -= 8;
          } else if (data.steps < 2000) {
            risk += 10; // Sedentary
          }
        }

        // Heart rate: High resting heart rate (>100 bpm) increases risk
        if (data.heartRate) {
          if (data.heartRate > 100) {
            risk += (data.heartRate - 100) * 0.2;
          } else if (data.heartRate < 60) {
            risk -= 5; // Good resting HR
          }
        }

        // Active time: More active time reduces risk
        if (data.activeTime) {
          // activeTime in minutes; 30+ min/day is recommended
          if (data.activeTime >= 30) {
            risk -= 12;
          } else if (data.activeTime >= 15) {
            risk -= 6;
          } else if (data.activeTime > 0) {
            risk -= 2;
          }
        }

        // Sleep duration: 7-9 hours is ideal
        if (data.sleepDuration) {
          if (data.sleepDuration >= 7 && data.sleepDuration <= 9) {
            risk -= 5; // Good sleep
          } else if (data.sleepDuration < 5 || data.sleepDuration > 10) {
            risk += 8; // Poor sleep affects heart health
          }
        }
      });
    }

    // Meal risk factor
    if (dayMeals.length > 0) {
      const avgRiskLevel = dayMeals.reduce((sum, m) => {
        const riskLevel = m.risk_level?.toLowerCase() || 'low';
        const riskScore = riskLevel.includes('high') ? 3 : riskLevel.includes('medium') ? 2 : 1;
        return sum + riskScore;
      }, 0) / dayMeals.length;
      risk += (avgRiskLevel - 1) * 5;
    }

    // Dietary preference (veg = lower risk)
    if (profileData.dietaryPreferences?.toLowerCase().includes('veg')) {
      risk -= 10;
    }

    return Math.max(0, Math.min(100, risk));
  }

  function calculateDiabetesRisk(profileData, dayMeals, glucoseReports, healthImports) {
    let risk = 40; // baseline

    // Age factor
    if (profileData.age) {
      risk += Math.max(0, (profileData.age - 45) * 0.4);
    }

    // BMI factor (stronger for diabetes)
    if (profileData.weightKg && profileData.heightCm) {
      const bmi = (profileData.weightKg / ((profileData.heightCm / 100) ** 2)).toFixed(1);
      if (bmi > 25) risk += (bmi - 25) * 3;
      if (bmi < 18.5) risk -= 10;
    }

    // Glucose level factor (PRIMARY INDICATOR for diabetes)
    if (glucoseReports.length > 0) {
      const avgGlucose = glucoseReports.reduce((sum, r) => sum + (r.extractedSugarLevel || 0), 0) / glucoseReports.length;
      // Diabetes diagnostic criteria: fasting glucose >= 126 mg/dL
      if (avgGlucose >= 126) {
        risk += 30; // Strong indicator of diabetes
      } else if (avgGlucose >= 100) {
        risk += 20; // Prediabetic range
      } else if (avgGlucose >= 70) {
        risk -= 10; // Good control
      }
    }

    // Health import factors (activity/exercise reduces diabetes risk)
    if (healthImports.length > 0) {
      healthImports.forEach(h => {
        const data = h.data || {};
        
        // Steps: Physical activity is crucial for diabetes prevention
        if (data.steps) {
          if (data.steps >= 10000) {
            risk -= 20; // Excellent activity level
          } else if (data.steps >= 5000) {
            risk -= 10;
          } else if (data.steps < 2000) {
            risk += 15; // Sedentary increases diabetes risk
          }
        }

        // Active time: Regular exercise critical for diabetes prevention
        if (data.activeTime) {
          // WHO recommends 150+ min/week moderate activity
          if (data.activeTime >= 30) {
            risk -= 18; // Daily recommended exercise
          } else if (data.activeTime >= 15) {
            risk -= 8;
          } else if (data.activeTime > 0) {
            risk -= 3;
          }
        }

        // Sleep duration: Poor sleep linked to increased diabetes risk
        if (data.sleepDuration) {
          if (data.sleepDuration >= 7 && data.sleepDuration <= 9) {
            risk -= 8; // Optimal sleep
          } else if (data.sleepDuration < 5 || data.sleepDuration > 10) {
            risk += 12; // Sleep deprivation or excess increases diabetes risk
          }
        }
      });
    }

    // Calorie intake
    if (dayMeals.length > 0) {
      const totalCalories = dayMeals.reduce((sum, m) => sum + (m.calories || 0), 0);
      const targetCalories = profileData.targetCalories || 2000;
      if (totalCalories > targetCalories * 1.2) risk += 15;
      if (totalCalories < targetCalories * 0.8) risk -= 5;
    }

    // Dietary preference
    if (profileData.dietaryPreferences?.toLowerCase().includes('low-carb')) {
      risk -= 8;
    }

    return Math.max(0, Math.min(100, risk));
  }

  const getRiskColor = (risk) => {
    if (risk >= 70) return '#ef4444'; // red
    if (risk >= 50) return '#f59e0b'; // amber
    return '#10b981'; // green
  };

  const containerStyle = {
    maxWidth: 1200,
    margin: '0 auto',
  };

  const headerStyle = {
    marginBottom: 24,
  };

  const titleStyle = {
    fontSize: 28,
    fontWeight: 800,
    color: '#111827',
    margin: '0 0 8px 0',
  };

  const subtitleStyle = {
    color: '#6b7280',
    margin: 0,
  };

  const cardStyle = {
    background: '#fff',
    padding: 20,
    borderRadius: 12,
    border: '1px solid #eef2f7',
    marginBottom: 20,
  };

  const chartsContainerStyle = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(500px, 1fr))',
    gap: 20,
    marginBottom: 20,
  };

  const chartStyle = {
    ...cardStyle,
    marginBottom: 0,
  };

  const chartTitleStyle = {
    fontSize: 18,
    fontWeight: 700,
    color: '#111827',
    marginBottom: 16,
  };

  const barContainerStyle = {
    display: 'flex',
    alignItems: 'flex-end',
    gap: 4,
    height: 200,
    marginBottom: 8,
  };

  const barStyle = (risk) => ({
    flex: 1,
    background: getRiskColor(risk),
    borderRadius: '4px 4px 0 0',
    height: `${risk * 2}px`,
    minHeight: '20px',
    opacity: 0.8,
    cursor: 'pointer',
    transition: 'opacity 200ms',
  });

  const labelStyle = {
    fontSize: 11,
    color: '#6b7280',
    textAlign: 'center',
  };

  const statsStyle = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
    gap: 12,
    marginTop: 16,
  };

  const statBoxStyle = {
    background: '#f9fafb',
    padding: 12,
    borderRadius: 8,
    border: '1px solid #f3f4f6',
  };

  const statLabelStyle = {
    fontSize: 12,
    color: '#6b7280',
    margin: 0,
  };

  const statValueStyle = (risk) => ({
    fontSize: 20,
    fontWeight: 700,
    color: getRiskColor(risk),
    margin: '4px 0 0 0',
  });

  if (loading) return <div style={containerStyle}><p>Loading analytics...</p></div>;
  if (error) return <div style={containerStyle}><p style={{ color: '#dc2626' }}>{error}</p></div>;

  return (
    <div style={containerStyle}>
      <header style={headerStyle}>
        <h2 style={titleStyle}>Health Analytics</h2>
        <p style={subtitleStyle}>Track your heart disease and diabetes risk based on your profile, meals, glucose reports, and imported health data.</p>
      </header>

      {!profile || !profile.age ? (
        <div style={cardStyle}>
          <p style={{ color: '#6b7280' }}>
            ⚠️ Please complete your <strong>Profile</strong> first (name, age, height, weight) to see analytics.
          </p>
        </div>
      ) : (
        <>
          {/* Weekly Charts */}
          <div style={chartsContainerStyle}>
            <div style={chartStyle}>
              <h3 style={chartTitleStyle}>Weekly Heart Disease Risk</h3>
              <div style={barContainerStyle}>
                {weeklyData.map((d, i) => (
                  <div key={i}>
                    <div
                      style={barStyle(d.heartRisk)}
                      title={`${d.day}: ${d.heartRisk.toFixed(0)}%`}
                    />
                    <div style={labelStyle}>{d.day}</div>
                  </div>
                ))}
              </div>
              <div style={statsStyle}>
                <div style={statBoxStyle}>
                  <p style={statLabelStyle}>Avg Risk</p>
                  <p style={statValueStyle(weeklyData.reduce((s, d) => s + d.heartRisk, 0) / weeklyData.length || 0)}>
                    {(weeklyData.reduce((s, d) => s + d.heartRisk, 0) / weeklyData.length || 0).toFixed(0)}%
                  </p>
                </div>
                <div style={statBoxStyle}>
                  <p style={statLabelStyle}>Highest Risk</p>
                  <p style={statValueStyle(Math.max(...weeklyData.map(d => d.heartRisk)))}>
                    {Math.max(...weeklyData.map(d => d.heartRisk)).toFixed(0)}%
                  </p>
                </div>
              </div>
            </div>

            <div style={chartStyle}>
              <h3 style={chartTitleStyle}>Weekly Diabetes Risk</h3>
              <div style={barContainerStyle}>
                {weeklyData.map((d, i) => (
                  <div key={i}>
                    <div
                      style={barStyle(d.diabetesRisk)}
                      title={`${d.day}: ${d.diabetesRisk.toFixed(0)}%`}
                    />
                    <div style={labelStyle}>{d.day}</div>
                  </div>
                ))}
              </div>
              <div style={statsStyle}>
                <div style={statBoxStyle}>
                  <p style={statLabelStyle}>Avg Risk</p>
                  <p style={statValueStyle(weeklyData.reduce((s, d) => s + d.diabetesRisk, 0) / weeklyData.length || 0)}>
                    {(weeklyData.reduce((s, d) => s + d.diabetesRisk, 0) / weeklyData.length || 0).toFixed(0)}%
                  </p>
                </div>
                <div style={statBoxStyle}>
                  <p style={statLabelStyle}>Highest Risk</p>
                  <p style={statValueStyle(Math.max(...weeklyData.map(d => d.diabetesRisk)))}>
                    {Math.max(...weeklyData.map(d => d.diabetesRisk)).toFixed(0)}%
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Monthly Charts */}
          <div style={chartsContainerStyle}>
            <div style={chartStyle}>
              <h3 style={chartTitleStyle}>Monthly Heart Disease Risk</h3>
              <div style={barContainerStyle}>
                {monthlyData.map((d, i) => (
                  <div key={i}>
                    <div
                      style={barStyle(d.heartRisk)}
                      title={`${d.week}: ${d.heartRisk.toFixed(0)}%`}
                    />
                    <div style={labelStyle}>{d.week}</div>
                  </div>
                ))}
              </div>
              <div style={statsStyle}>
                <div style={statBoxStyle}>
                  <p style={statLabelStyle}>Avg Risk</p>
                  <p style={statValueStyle(monthlyData.reduce((s, d) => s + d.heartRisk, 0) / monthlyData.length || 0)}>
                    {(monthlyData.reduce((s, d) => s + d.heartRisk, 0) / monthlyData.length || 0).toFixed(0)}%
                  </p>
                </div>
                <div style={statBoxStyle}>
                  <p style={statLabelStyle}>Highest Risk</p>
                  <p style={statValueStyle(Math.max(...monthlyData.map(d => d.heartRisk)))}>
                    {Math.max(...monthlyData.map(d => d.heartRisk)).toFixed(0)}%
                  </p>
                </div>
              </div>
            </div>

            <div style={chartStyle}>
              <h3 style={chartTitleStyle}>Monthly Diabetes Risk</h3>
              <div style={barContainerStyle}>
                {monthlyData.map((d, i) => (
                  <div key={i}>
                    <div
                      style={barStyle(d.diabetesRisk)}
                      title={`${d.week}: ${d.diabetesRisk.toFixed(0)}%`}
                    />
                    <div style={labelStyle}>{d.week}</div>
                  </div>
                ))}
              </div>
              <div style={statsStyle}>
                <div style={statBoxStyle}>
                  <p style={statLabelStyle}>Avg Risk</p>
                  <p style={statValueStyle(monthlyData.reduce((s, d) => s + d.diabetesRisk, 0) / monthlyData.length || 0)}>
                    {(monthlyData.reduce((s, d) => s + d.diabetesRisk, 0) / monthlyData.length || 0).toFixed(0)}%
                  </p>
                </div>
                <div style={statBoxStyle}>
                  <p style={statLabelStyle}>Highest Risk</p>
                  <p style={statValueStyle(Math.max(...monthlyData.map(d => d.diabetesRisk)))}>
                    {Math.max(...monthlyData.map(d => d.diabetesRisk)).toFixed(0)}%
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Risk Color Legend */}
          <div style={cardStyle}>
            <h3 style={chartTitleStyle}>Risk Level Legend</h3>
            <div style={{ display: 'flex', gap: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 20, height: 20, background: '#10b981', borderRadius: 4 }} />
                <span style={{ color: '#6b7280' }}>Low Risk (0-49%)</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 20, height: 20, background: '#f59e0b', borderRadius: 4 }} />
                <span style={{ color: '#6b7280' }}>Moderate Risk (50-69%)</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 20, height: 20, background: '#ef4444', borderRadius: 4 }} />
                <span style={{ color: '#6b7280' }}>High Risk (70%+)</span>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
