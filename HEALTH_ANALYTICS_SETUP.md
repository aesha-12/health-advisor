# Health Analytics Dashboard - Setup Complete ✅

## Overview
I've successfully created a **Health Analytics dashboard** that tracks **heart disease** and **diabetes risk** trends based on patient profile data and meal history.

## Components Created

### 1. **HealthAnalytics.jsx** (`src/components/HealthAnalytics.jsx`)
- Displays **weekly** and **monthly** risk trend charts
- Shows **heart disease risk** and **diabetes risk** side-by-side
- Risk calculations based on:
  - **Age**: Older patients have higher baseline risk
  - **BMI**: Calculated from height & weight; higher BMI = higher risk
  - **Meal Data**: Daily risk levels from Gemini AI analysis
  - **Calorie Intake**: Compared against target calories
  - **Dietary Preferences**: Vegetarian/low-carb diets reduce risk

#### Key Features:
- ✅ **Visual bar charts** (green=low, amber=moderate, red=high)
- ✅ **Average & highest risk** metrics per period
- ✅ **Risk color legend** (0-49% = Low, 50-69% = Moderate, 70%+ = High)
- ✅ **Responsive grid layout** (2-column charts)
- ✅ **Automatic data loading** from Firestore on mount
- ✅ All inline styling (no external libraries needed)

### 2. **Updated MealTracker.jsx** 
Now persists meals to Firestore instead of local React state:
- Meals saved to: `profiles/{uid}/meals` collection
- Each meal includes: `food_name`, `calories`, `risk_level`, `advice`, `timestamp`
- Added **delete meal** functionality
- **Auto-loads** meals from Firestore on component mount
- Timestamps properly formatted with `toLocaleString()`

### 3. **Updated App.jsx**
- Imported `HealthAnalytics` component
- Added `analytics` tab rendering
- Passed `user` prop to `MealTracker` (required for Firestore)

### 4. **Updated Sidebar.jsx**
- Added **📈 Health Analytics** navigation button
- Active state styling when selected
- Positioned between "My Profile" and logout section

## Firestore Data Structure

### Meal Collection
```
profiles/{uid}/
├── meals/
│   ├── {docId1}
│   │   ├── food_name: "Grilled Chicken Salad"
│   │   ├── calories: 350
│   │   ├── risk_level: "Low"
│   │   ├── advice: "Good choice, high protein low carb"
│   │   └── timestamp: Timestamp(2024-01-15T14:30:00Z)
│   │
│   └── {docId2}
│       ├── food_name: "Pizza"
│       ├── calories: 850
│       ├── risk_level: "High"
│       ├── advice: "High calories and saturated fat"
│       └── timestamp: Timestamp(2024-01-15T19:00:00Z)
```

## Risk Calculation Algorithm

### Heart Disease Risk
```
baseline = 50%
+ age_factor: max(0, (age - 40) * 0.5)
+ bmi_factor: if (bmi > 25) then (bmi - 25) * 2
- veg_factor: if dietary_preference.includes('veg') then -10
+ meal_risk: avg(risk_levels) * 5
= final risk (clamped 0-100%)
```

### Diabetes Risk
```
baseline = 40%
+ age_factor: max(0, (age - 45) * 0.4)
+ bmi_factor: if (bmi > 25) then (bmi - 25) * 3 (stronger weight)
+ calorie_factor: if (total_calories > target * 1.2) then +15
- low_carb_factor: if dietary_preference.includes('low-carb') then -8
= final risk (clamped 0-100%)
```

## How to Use

### 1. **Setup Profile First**
- Click **👤 My Profile** in sidebar
- Enter: Name, Age, Height (cm), Weight (kg), Dietary Preferences, Target Calories
- Save the profile

### 2. **Log Meals**
- Click **🍎 Meal Tracker**
- Upload a meal photo
- Click **✨ Analyze Meal** (Gemini AI extracts: food name, calories, health risk)
- Click **✅ Add to Today's Meals** (saved to Firestore)
- Meals persist across sessions and tabs

### 3. **View Health Analytics**
- Click **📈 Health Analytics** in sidebar
- See **weekly trend** charts (7 days)
- See **monthly trend** charts (5 weeks)
- Charts show both heart disease & diabetes risk simultaneously
- Hover over bars to see exact risk percentages

## Testing Checklist

- [ ] **Profile**: Create profile with all fields (especially age, height, weight)
- [ ] **Meal Tracker**: 
  - Upload meal photos
  - Verify meals save to Firestore
  - Check "Delete" button works
  - Refresh page - meals should still be there
- [ ] **Health Analytics**:
  - Verify it shows "complete your Profile first" if no age entered
  - Add 5+ meals over multiple days
  - Check weekly charts update
  - Check color coding (green → amber → red)
  - Verify average & highest risk stats
- [ ] **Sidebar**: All 5 tabs clickable and switch content

## Firestore Permissions Required

Ensure your Firestore rules allow meals collection:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /profiles/{userId} {
      allow read, write: if request.auth.uid == userId;
      
      match /meals/{mealId} {
        allow read, write: if request.auth.uid == userId;
      }
      
      match /medical_reports/{reportId} {
        allow read, write: if request.auth.uid == userId;
      }
    }
  }
}
```

## Known Limitations

1. **Risk calculations are simplified models** - Not based on medical research, for demo purposes only
2. **Gemini API rate limits** - If you hit limits, wait for quota refresh or use smaller images
3. **Max file sizes**:
   - Medical reports: 750KB (Firestore 1MB doc limit)
   - Meal images: 10MB (network dependent)
4. **Historical data bucketing**: Weekly groups by exact calendar week (Monday-Sunday)

## Next Steps (Optional)

1. **Connect Dashboard to actual data**:
   - Update Dashboard.jsx to pull real calories from MealTracker
   - Show recent meals in dashboard

2. **Add export functionality**:
   - Export risk charts as PDF/PNG
   - Generate health reports

3. **Enhance risk model**:
   - Include exercise/activity level
   - Add medication history
   - Compare against medical guidelines

4. **Real-time updates**:
   - Use Firestore listeners instead of one-time load
   - Charts update as new meals are added

## Files Changed

```
src/
├── App.jsx (added HealthAnalytics import & tab)
├── components/
│   ├── HealthAnalytics.jsx (NEW - risk charts)
│   ├── MealTracker.jsx (updated - Firestore persistence)
│   └── Sidebar.jsx (added analytics button)
```

## Support

If you encounter issues:

1. **Charts not showing?** → Make sure profile has age, height, weight set
2. **No meals showing?** → Add 3-5 meals via Meal Tracker first
3. **Risk scores seem off?** → Check your profile BMI = weight(kg) / height²(m)
4. **Meals not persisting?** → Check Firestore rules allow `profiles/{uid}/meals` read/write
