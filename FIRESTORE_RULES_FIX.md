# Firestore Rules Fix - Meal Tracker Storage

## Problem
Meals are not persisting because Firestore rules don't allow the `meals` subcollection.

## Solution: Update Firestore Security Rules

1. **Go to Firebase Console**:
   - Navigate to: https://console.firebase.google.com/
   - Select project: **ai-health-advisor-a375f**
   - Go to **Firestore Database** → **Rules** tab

2. **Replace existing rules with this**:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Allow authenticated users full access to their profile and subcollections
    match /profiles/{userId} {
      allow read, write: if request.auth.uid == userId;
      
      // Allow access to all subcollections under profiles/{userId}
      match /{document=**} {
        allow read, write: if request.auth.uid == userId;
      }
    }
  }
}
```

3. **Click "Publish"** button

## What This Allows

✅ `profiles/{uid}` - Profile data (name, age, height, weight, etc.)
✅ `profiles/{uid}/meals/{mealId}` - Individual meals (new subcollection)
✅ `profiles/{uid}/medical_reports/{reportId}` - Medical files (existing subcollection)

## How to Check If It's Working

1. Open **Browser Console** (F12 in Chrome)
2. Go to **Meal Tracker** tab
3. Upload a meal photo and click "Add to Today's Meals"
4. Check console for messages:
   - ✅ `"Meal saved successfully to Firestore"` = Working!
   - ❌ `"permission-denied"` = Rules still wrong, try again
   - ❌ `"Failed to load meals"` = Database issue

## Firestore Database Structure (after fix)

```
firestore
└── profiles/
    ├── {userID1}/
    │   ├── displayName: "John Doe"
    │   ├── age: 30
    │   ├── heightCm: 180
    │   ├── weightKg: 75
    │   ├── dietaryPreferences: "Balanced"
    │   ├── targetCalories: 2000
    │   ├── updatedAt: timestamp
    │   │
    │   ├── meals/  ← NEW SUBCOLLECTION
    │   │   ├── meal1/
    │   │   │   ├── food_name: "Grilled Chicken"
    │   │   │   ├── calories: 350
    │   │   │   ├── risk_level: "Low"
    │   │   │   ├── advice: "Good choice"
    │   │   │   └── timestamp: 2024-01-15...
    │   │   │
    │   │   └── meal2/
    │   │       ├── food_name: "Pizza"
    │   │       ├── calories: 800
    │   │       ├── risk_level: "High"
    │   │       ├── advice: "High in salt"
    │   │       └── timestamp: 2024-01-15...
    │   │
    │   └── medical_reports/  ← EXISTING SUBCOLLECTION
    │       ├── report1/
    │       │   ├── fileName: "blood_test.pdf"
    │       │   ├── size: 500000
    │       │   ├── data: "base64string..."
    │       │   └── createdAt: timestamp
    │
    └── {userID2}/
        └── ... (same structure)
```

## Testing Steps

1. **Update rules** (above) and click Publish
2. **Refresh browser** (Ctrl+F5 or Cmd+Shift+R)
3. **Login** to the app
4. **Go to Meal Tracker**
5. **Upload a meal photo** (try a small image first)
6. **Click "✨ Analyze Meal"** and wait for Gemini response
7. **Click "✅ Add to Today's Meals"**
8. **Check console** for success message
9. **Refresh the page** - meals should still be there
10. **Check Firestore Console** - meals should appear in `profiles/{uid}/meals` collection

## Troubleshooting

| Issue | Solution |
|-------|----------|
| Still getting "permission-denied" | Firestore rules didn't publish. Retry or check if rules syntax is correct. |
| Meals appear but disappear on refresh | Meals not saved to Firestore. Check console for errors. |
| "Failed to load meals" error on startup | Check Firestore is accessible and rules allow read access. |
| Gemini API errors (429 rate limit) | Wait 1 minute and try again, or use smaller meal images. |

## Need Help?

1. **Check Firestore Rules** in Firebase Console to confirm changes published
2. **Open Browser Console** (F12) to see error messages
3. **Check Firestore Collections** in Firebase Console to see if meals appear after saving
4. **Test with simple data** - manually add a document to `profiles/{uid}/meals` to verify rules work
