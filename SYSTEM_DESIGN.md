# Aura: Nutrition & Lifestyle Optimization System Architecture
*Version 1.0.0*

This document outlines the production-ready architecture, accurate nutritional logic, gamification mathematics, and AI boundaries for the Aura nutrition tracking application. It adheres strictly to the principles of data transparency, scientific accuracy, and modular scalability.

---

## 1. Full Application Architecture

**Frontend Stack:**
- **Framework:** React 18 with Vite (TypeScript)
- **Styling:** Tailwind CSS (Pastel color palette, zero-state design principles)
- **Animation:** Motion/React (Purposeful micro-interactions, less than 300ms duration)
- **Structure:** Modular feature-based structure (`/auth`, `/dashboard`, `/log`, `/coach`, `/profile`)

**Backend & Data Layer:**
- **Infrastructure:** Firebase / Cloud Firestore (Enterprise scalable NoSQL)
- **Authentication:** Firebase Auth (Secure token-based sessions)
- **AI Engine:** Google GenAI (Gemini 2.5 Flash) via server-less SDK integration

**Core Principles:**
- **Zero-State Truth:** No dummy data is exposed to users. Dashboards gracefully handle "empty" states by guiding the user to input real data.
- **Offline & Cache Flow:** Leveraging Firestore's local cache where possible to ensure sub-10ms perceived load times.

---

## 2. BMI + Calorie Calculation System

Aura utilizes validated scientific formulas for baseline calculations. All outputs are presented as *estimates* based on the provided parameters.

### BMI Calculation
**Formula:** `BMI = weight (kg) / (height (m))²`
**Classification (WHO Standards):**
- `< 18.5`: Underweight
- `18.5 - 24.9`: Normal Weight
- `25.0 - 29.9`: Overweight
- `≥ 30.0`: Obese

### Energy Expenditure (Mifflin-St Jeor)
We prefer Mifflin-St Jeor over Harris-Benedict as clinical studies show a ~5% higher accuracy rate in predicting resting metabolic rate (RMR) in modern populations.

**BMR Formulas:**
- **Male:** `BMR = (10 × weight_kg) + (6.25 × height_cm) - (5 × age_years) + 5`
- **Female:** `BMR = (10 × weight_kg) + (6.25 × height_cm) - (5 × age_years) - 161`

**TDEE (Total Daily Energy Expenditure):**
`TDEE = BMR × Activity Multiplier`
- Sedentary: `1.2`
- Lightly Active: `1.375`
- Moderately Active: `1.55`
- Very Active: `1.725`
- Extra Active: `1.9`

**Goal Adjustment Rules:**
- **Fat Loss:** `TDEE - 500 kcal` (Standard safe deficit for ~0.5kg loss/week)
- **Maintenance:** `TDEE ± 0 kcal`
- **Muscle Gain:** `TDEE + 250 to 500 kcal` (Controlled surplus to minimize fat gain)

---

## 3. Automatic 7-Day Diet Generation Logic

The diet generation system uses an orchestrated prompt to Gemini 2.5 Flash, feeding it the rigid mathematical constraints determined above.

**Generation Pipeline:**
1. **User Profile Ingestion:** Extract Age, Weight, Height, Gender, Calorie Target, and Goal Type.
2. **Constraint Enforcement:** Inject a strict prompt forbidding extreme diets (e.g., advising eating under 1200 kcal/day is strictly blocked).
3. **Cultural Context Injection:** Explicitly instruct the inclusion of local cuisine (e.g., Turkish dishes like *Menemen*, *Izgara Tavuk*) while maintaining macronutrient macros.
4. **LLM Execution:** The AI generates a structured, day-by-day markdown output predicting Breakfast, Lunch, Dinner, and a Snack, balancing macros towards standard distribution (~30% P / ~40% C / ~30% F).

---

## 4. Sample 7-Day Plan Output (Extract)

*Note: This is an AI-generated estimate based on ~2200 kcal daily objective.*

**Day 1: Monday**
*   **Breakfast (450 kcal):** 
    Menemen (2 eggs, tomatoes, peppers, cooked in minimal oil), 2 slices of whole grain bread, 1 cup green tea. *(20g Protein, 45g Carbs, 18g Fat)*
*   **Lunch (600 kcal):** 
    Izgara Tavuk Göğsü (150g grilled chicken breast), 1 cup bulgur pilaf, large shepherd salad (Çoban Salata) with 1 tsp olive oil. *(42g Protein, 55g Carbs, 12g Fat)*
*   **Snack (250 kcal):** 
    1 medium apple, 1 handful of almonds (approx. 20g). *(5g Protein, 30g Carbs, 12g Fat)*
*   **Dinner (700 kcal):** 
    Fırınlanmış Somon (150g baked salmon), steamed asparagus, 1 medium baked potato (Kumpir style, minimal butter). *(35g Protein, 45g Carbs, 30g Fat)*

---

## 5. Database Schema (Firestore)

Based on the `firebase-blueprint.json` implementation:

```typescript
// Users Collection
interface User {
  uid: string;
  email: string;
  displayName: string;
  age: number;
  weight: number;      // Current (kg)
  targetWeight: number;// Goal (kg)
  height: number;      // (cm)
  gender: 'male' | 'female';
  activityLevel: 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
  goalType: 'lose' | 'maintain' | 'gain';
  dailyCalorieTarget: number;
  language: 'en' | 'tr';
  xp: number;          // Gamification
  league: 'bronze' | 'silver' | 'gold' | 'diamond';
}

// FoodLogs Collection (Sub-collection under User or Root with userId)
interface FoodLog {
  userId: string;
  timestamp: Date;     // YYYY-MM-DD for fast querying
  name: string;        // Food name or AI detection result
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
}

// Feedback Collection
interface Feedback {
  userId: string;
  feedbackType: 'bug' | 'feature';
  message: string;
  createdAt: Date;
}
```

---

## 6. Gamification System Logic

Gamification relies on proven behavioral science patterns without obfuscating health metrics.

**XP Accumulation Math:**
- `+10 XP`: Log a meal (Max 4 times/day)
- `+50 XP`: Hit daily calorie target within a ±5% margin
- `+100 XP`: Log weight consistently for 7 days (Streak Bonus)
- `+20 to +100 XP`: Complete daily interactive missions (e.g., Drink 2L water)

**League Progression Tiers:**
- **Bronze:** 0 – 200 XP
- **Silver:** 201 – 500 XP
- **Gold:** 501 – 1500 XP
- **Diamond:** 1501+ XP

*Future: Decay mechanics. If a user doesn't log for 72 hours, they lose a fraction of XP, preventing stale leaderboards.*

---

## 7. AI System Boundaries (Strict Mode)

Aura utilizes AI strictly as a facilitator, not a definitive medical authority.

**Strict AI Rules:**
1. **No Data Fabrication:** The AI Coach cannot assume a user ate breakfast if there is no log. It must prompt: *"I see you haven't logged breakfast yet. What did you have?"*
2. **Context Limits:** The AI can only reference the last 7 days of logs to offer advice.
3. **Medical Disclaimer Enforcement:** Standard prompts force the model to refuse diagnosing eating disorders or severe metabolic conditions, redirecting to medical professionals.
4. **Accuracy Transparency:** Visual scan feature yields are presented with confirmation buttons (`Log 00 kcal`), allowing human-in-the-loop validation.

---

## 8. UX Flow Architecture

**1. First Launch (Onboarding):**
Welcome -> Select Language -> Enter Core Metrics (Age, Weight, Height) -> Select Goal -> Calculate TDEE/BMI -> Generate Profile.
**2. Daily Loop:**
Dashboard (View Remaining Calories & Missions) -> Quick Log (Search DB or Snap Photo) -> Claim Mission XP.
**3. Weekly Loop:**
Profile View (Re-weigh & Update Biometrics) -> AI Coach (Ask for weekly trend review).

---

## 9. Version Roadmap

*   **v1.0 (Current):** Foundational Calorie Tracking, TDEE Onboarding, Basic Gemini Visual Scanning, Static Food Database, Gamification MVP (XP/Leagues/Missions).
*   **v2.0 (Growth):** Integration with Apple Health & Google Fit (Step mapping to calorie offsets), Barcode Scanning via ZXing, Social Leaderboards.
*   **v3.0 (Retention):** Automated Macro-level Coach. The AI sends proactive push notifications (e.g., *"You're 30g short on protein today, consider a greek yogurt"*).
*   **v4.0 (Monetization):** Premium Tiers. Advanced bloodwork data integration, personalized chef-driven recipes syncing with local grocery delivery APIs.

---

## 10. Future Expansion Ideas

- **Hyper-Local Databases:** Expanding the food database via crowd-sourcing validated user entries.
- **Wearable API Sync:** Real-time heart rate variation (HRV) mapping against meal timings to deduce food intolerance or digestional stress.
- **Predictive Analytics:** Forecasting weight trends a month out based on standard deviations in week-to-week logging consistency.
- **Multiplayer Goals:** "Squad Goals" where small groups pool XP towards shared lifestyle objectives.
