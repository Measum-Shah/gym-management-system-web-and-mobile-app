from typing import List, Optional
import numpy as np
from fastapi import FastAPI
from pydantic import BaseModel
from sklearn.linear_model import LinearRegression
from sklearn.metrics.pairwise import cosine_similarity

app = FastAPI(title="SmartGym AI Engine", version="1.0.0")

GOAL_MAP = {"fat_loss": 0, "maintenance": 1, "endurance": 2, "muscle_gain": 3}
BMI_MAP = {"Underweight": 0, "Normal": 1, "Overweight": 2, "Obese": 3}

# Curated diet templates indexed by feature vector [bmi_idx, goal_idx, target_kcal]
DIET_LIBRARY = [
    {
        "id": "diet_lean_cut",
        "title": "High-Protein Fat Loss Plan",
        "vec": [2.0, 0.0, 1750.0],
        "meals": [
            {"slot": "Breakfast", "name": "Egg White Omelette & Oats", "items": ["3 egg whites + 1 whole egg", "45g rolled oats", "1/2 cup berries"], "calories": 380, "protein": 28, "carbs": 40, "fat": 10},
            {"slot": "Lunch", "name": "Grilled Chicken & Quinoa Bowl", "items": ["160g grilled chicken breast", "120g cooked quinoa", "Mixed greens + olive oil"], "calories": 540, "protein": 46, "carbs": 45, "fat": 16},
            {"slot": "Snack", "name": "Greek Yogurt & Almonds", "items": ["170g low-fat Greek yogurt", "15g almonds", "1 apple"], "calories": 260, "protein": 19, "carbs": 24, "fat": 9},
            {"slot": "Dinner", "name": "Baked Fish & Steamed Vegetables", "items": ["170g white fish or salmon", "200g broccoli & carrots", "100g sweet potato"], "calories": 470, "protein": 38, "carbs": 38, "fat": 14},
        ],
    },
    {
        "id": "diet_low_impact_cut",
        "title": "Metabolic Reset Calorie Deficit",
        "vec": [3.0, 0.0, 1850.0],
        "meals": [
            {"slot": "Breakfast", "name": "Boiled Eggs & Whole Grain Toast", "items": ["2 boiled eggs", "2 slices whole wheat toast", "1/2 avocado"], "calories": 410, "protein": 20, "carbs": 34, "fat": 20},
            {"slot": "Lunch", "name": "Lentil & Grilled Chicken Salad", "items": ["150g grilled chicken", "1 cup cooked lentils", "Cucumber, tomato, lemon dressing"], "calories": 520, "protein": 42, "carbs": 48, "fat": 12},
            {"slot": "Snack", "name": "Cottage Cheese & Cucumber", "items": ["150g low-fat cottage cheese", "Sliced cucumber & bell peppers"], "calories": 190, "protein": 20, "carbs": 10, "fat": 6},
            {"slot": "Dinner", "name": "Turkey Stir-Fry & Brown Rice", "items": ["160g lean turkey/chicken mince", "100g brown rice", "Mixed stir-fry veggies"], "calories": 510, "protein": 40, "carbs": 48, "fat": 14},
        ],
    },
    {
        "id": "diet_clean_bulk",
        "title": "Clean Lean Muscle Surplus",
        "vec": [0.0, 3.0, 2750.0],
        "meals": [
            {"slot": "Breakfast", "name": "Protein Oats & Peanut Butter", "items": ["80g oats", "1 scoop whey or 3 whole eggs", "1 tbsp peanut butter", "1 banana"], "calories": 650, "protein": 38, "carbs": 78, "fat": 20},
            {"slot": "Lunch", "name": "Chicken, Basmati Rice & Avocado", "items": ["200g chicken breast", "220g cooked basmati rice", "1/2 avocado + salad"], "calories": 780, "protein": 52, "carbs": 85, "fat": 22},
            {"slot": "Snack", "name": "Banana Smoothie & Mixed Nuts", "items": ["300ml milk", "1 banana", "30g mixed nuts", "1 tbsp honey"], "calories": 480, "protein": 18, "carbs": 52, "fat": 22},
            {"slot": "Dinner", "name": "Beef or Salmon with Sweet Potato", "items": ["200g lean beef or salmon", "220g roasted sweet potato", "Steamed green beans"], "calories": 740, "protein": 48, "carbs": 68, "fat": 26},
        ],
    },
    {
        "id": "diet_balanced_maint",
        "title": "Balanced Performance Maintenance",
        "vec": [1.0, 1.0, 2200.0],
        "meals": [
            {"slot": "Breakfast", "name": "Scrambled Eggs, Toast & Fruit", "items": ["3 eggs", "2 whole grain toast", "1 orange"], "calories": 480, "protein": 24, "carbs": 46, "fat": 20},
            {"slot": "Lunch", "name": "Grilled Chicken Rice Bowl", "items": ["170g grilled chicken", "160g rice", "Roasted vegetables"], "calories": 620, "protein": 44, "carbs": 66, "fat": 16},
            {"slot": "Snack", "name": "Yogurt Parfait", "items": ["180g Greek yogurt", "30g granola", "Berries"], "calories": 320, "protein": 20, "carbs": 38, "fat": 8},
            {"slot": "Dinner", "name": "Grilled Fish, Couscous & Greens", "items": ["180g fish", "140g couscous", "Spinach & olive oil"], "calories": 580, "protein": 42, "carbs": 52, "fat": 18},
        ],
    },
    {
        "id": "diet_endurance_fuel",
        "title": "Endurance & Conditioning Fuel",
        "vec": [1.0, 2.0, 2400.0],
        "meals": [
            {"slot": "Breakfast", "name": "Oatmeal, Banana & Boiled Eggs", "items": ["70g oats", "1 banana", "2 boiled eggs"], "calories": 540, "protein": 24, "carbs": 74, "fat": 14},
            {"slot": "Lunch", "name": "Pasta with Chicken & Marinara", "items": ["180g whole wheat pasta", "160g chicken", "Tomato basil sauce"], "calories": 690, "protein": 44, "carbs": 88, "fat": 14},
            {"slot": "Snack", "name": "Apple, Peanut Butter & Whey", "items": ["1 apple", "20g peanut butter", "1 scoop protein"], "calories": 350, "protein": 28, "carbs": 30, "fat": 12},
            {"slot": "Dinner", "name": "Salmon, Rice & Steamed Broccoli", "items": ["170g salmon", "180g rice", "150g broccoli"], "calories": 670, "protein": 40, "carbs": 68, "fat": 22},
        ],
    },
]

WORKOUT_LIBRARY = [
    {
        "id": "wo_fat_loss",
        "title": "Fat Loss & Metabolic Conditioning",
        "vec": [2.0, 0.0, 1800.0],
        "days": [
            {"day": "Monday", "focus": "Full Body Strength + Core", "exercises": [{"name": "Goblet Squat", "sets": 3, "reps": "12"}, {"name": "Dumbbell Bench Press", "sets": 3, "reps": "12"}, {"name": "Lat Pulldown", "sets": 3, "reps": "12"}, {"name": "Plank Hold", "sets": 3, "reps": "45s"}]},
            {"day": "Tuesday", "focus": "Cardio & Core Conditioning", "exercises": [{"name": "Incline Treadmill Walk", "sets": 1, "reps": "25 min"}, {"name": "Bicycle Crunches", "sets": 3, "reps": "20"}, {"name": "Mountain Climbers", "sets": 3, "reps": "30s"}]},
            {"day": "Thursday", "focus": "Lower Body & Glutes", "exercises": [{"name": "Leg Press", "sets": 4, "reps": "12"}, {"name": "Romanian Deadlift", "sets": 3, "reps": "10"}, {"name": "Walking Lunges", "sets": 3, "reps": "12/leg"}]},
            {"day": "Saturday", "focus": "HIIT & Mobility", "exercises": [{"name": "Rowing Machine Intervals", "sets": 6, "reps": "45s on / 45s off"}, {"name": "Kettlebell Swings", "sets": 3, "reps": "15"}, {"name": "Full Body Stretching", "sets": 1, "reps": "15 min"}]},
        ],
    },
    {
        "id": "wo_low_impact",
        "title": "Joint-Friendly Fat Burn & Strength",
        "vec": [3.0, 0.0, 1850.0],
        "days": [
            {"day": "Monday", "focus": "Low-Impact Cardio + Upper", "exercises": [{"name": "Elliptical Trainer", "sets": 1, "reps": "20 min"}, {"name": "Seated Chest Press", "sets": 3, "reps": "12"}, {"name": "Seated Cable Row", "sets": 3, "reps": "12"}]},
            {"day": "Wednesday", "focus": "Lower Body Machine Circuit", "exercises": [{"name": "Leg Press", "sets": 3, "reps": "12"}, {"name": "Leg Curl", "sets": 3, "reps": "12"}, {"name": "Seated Calf Raise", "sets": 3, "reps": "15"}]},
            {"day": "Friday", "focus": "Core, Posture & Cycling", "exercises": [{"name": "Stationary Bike", "sets": 1, "reps": "25 min"}, {"name": "Bird-Dog", "sets": 3, "reps": "12/side"}, {"name": "Face Pulls", "sets": 3, "reps": "15"}]},
        ],
    },
    {
        "id": "wo_hypertrophy",
        "title": "4-Day Hypertrophy & Strength Split",
        "vec": [0.0, 3.0, 2750.0],
        "days": [
            {"day": "Monday", "focus": "Upper Push (Chest, Shoulders, Triceps)", "exercises": [{"name": "Barbell Bench Press", "sets": 4, "reps": "8-10"}, {"name": "Overhead Dumbbell Press", "sets": 3, "reps": "10"}, {"name": "Incline Dumbbell Fly", "sets": 3, "reps": "12"}, {"name": "Tricep Rope Pushdown", "sets": 3, "reps": "12"}]},
            {"day": "Tuesday", "focus": "Lower Body Quad Focus", "exercises": [{"name": "Barbell Back Squat", "sets": 4, "reps": "8"}, {"name": "Leg Press", "sets": 3, "reps": "12"}, {"name": "Leg Extension", "sets": 3, "reps": "15"}, {"name": "Standing Calf Raise", "sets": 4, "reps": "15"}]},
            {"day": "Thursday", "focus": "Upper Pull (Back, Biceps)", "exercises": [{"name": "Pull-Ups or Lat Pulldown", "sets": 4, "reps": "8-10"}, {"name": "Barbell Bent-Over Row", "sets": 4, "reps": "10"}, {"name": "Face Pulls", "sets": 3, "reps": "15"}, {"name": "Dumbbell Bicep Curl", "sets": 3, "reps": "12"}]},
            {"day": "Friday", "focus": "Lower Posterior & Core", "exercises": [{"name": "Romanian Deadlift", "sets": 4, "reps": "8-10"}, {"name": "Bulgarian Split Squat", "sets": 3, "reps": "10/leg"}, {"name": "Hanging Leg Raise", "sets": 3, "reps": "12"}]},
        ],
    },
    {
        "id": "wo_balanced",
        "title": "Balanced Athletic Fitness",
        "vec": [1.0, 1.0, 2200.0],
        "days": [
            {"day": "Monday", "focus": "Upper Body Strength", "exercises": [{"name": "Dumbbell Bench Press", "sets": 3, "reps": "10"}, {"name": "Seated Row", "sets": 3, "reps": "10"}, {"name": "Shoulder Press", "sets": 3, "reps": "12"}]},
            {"day": "Wednesday", "focus": "Lower Body & Core", "exercises": [{"name": "Goblet Squat", "sets": 4, "reps": "10"}, {"name": "Hip Thrust", "sets": 3, "reps": "12"}, {"name": "Dead Bug", "sets": 3, "reps": "12/side"}]},
            {"day": "Friday", "focus": "Conditioning & Mobility", "exercises": [{"name": "Treadmill Run / Row", "sets": 1, "reps": "20 min"}, {"name": "Farmer's Walk", "sets": 3, "reps": "40m"}, {"name": "Mobility Flow", "sets": 1, "reps": "15 min"}]},
        ],
    },
    {
        "id": "wo_endurance",
        "title": "Endurance & Stamina Builder",
        "vec": [1.0, 2.0, 2400.0],
        "days": [
            {"day": "Monday", "focus": "Zone 2 Cardio + Core", "exercises": [{"name": "Steady-State Run/Bike", "sets": 1, "reps": "35 min"}, {"name": "Plank Variations", "sets": 3, "reps": "45s"}]},
            {"day": "Wednesday", "focus": "Strength Endurance Circuit", "exercises": [{"name": "Kettlebell Goblet Squat", "sets": 3, "reps": "15"}, {"name": "Push-Ups", "sets": 3, "reps": "15"}, {"name": "TRX / Cable Row", "sets": 3, "reps": "15"}]},
            {"day": "Friday", "focus": "Tempo Intervals", "exercises": [{"name": "Bike/Row Tempo Intervals", "sets": 5, "reps": "3 min fast / 1 min easy"}, {"name": "Box Step-Ups", "sets": 3, "reps": "15/leg"}]},
        ],
    },
]


class RecommendRequest(BaseModel):
    bmiCategory: str = "Normal"
    goal: str = "maintenance"
    calorieTarget: int = 2000
    recentAdherence: Optional[float] = None


class WeightLogItem(BaseModel):
    dayOffset: float
    weightKg: float


class ForecastRequest(BaseModel):
    logs: List[WeightLogItem]


class MemberChurnInput(BaseModel):
    userId: str
    name: str
    accountAgeDays: int = 30
    daysSinceLastCheckin: int = 0
    checkinsLast7Days: int = 0
    checkinsLast15Days: int = 0
    checkinsPrev15Days: int = 0
    daysUntilExpiry: int = 0
    membershipStatus: str = "Pending"


class ChurnRequest(BaseModel):
    members: List[MemberChurnInput]


def match_best(query_vec, library):
    # Normalize calorie dimension by 1000 so features are comparable
    q = np.array([[query_vec[0], query_vec[1], query_vec[2] / 1000.0]])
    lib_vecs = np.array([[item["vec"][0], item["vec"][1], item["vec"][2] / 1000.0] for item in library])
    sims = cosine_similarity(q, lib_vecs)[0]
    best_idx = int(np.argmax(sims))
    return library[best_idx], float(sims[best_idx])


@app.get("/health")
def health():
    return {"status": "ok", "engine": "scikit-learn"}


@app.post("/recommend")
def recommend(req: RecommendRequest):
    bmi_idx = float(BMI_MAP.get(req.bmiCategory, 1))
    goal_idx = float(GOAL_MAP.get(req.goal, 1))
    query = [bmi_idx, goal_idx, float(req.calorieTarget)]

    diet_tpl, diet_score = match_best(query, DIET_LIBRARY)
    wo_tpl, wo_score = match_best(query, WORKOUT_LIBRARY)

    # Scale meal calories proportionally to user's exact calorieTarget
    base_total = sum(m["calories"] for m in diet_tpl["meals"]) or 2000
    scale = req.calorieTarget / base_total
    scaled_meals = []
    for m in diet_tpl["meals"]:
        scaled_meals.append({
            "slot": m["slot"],
            "name": m["name"],
            "items": m["items"],
            "calories": round(m["calories"] * scale),
            "protein": round(m["protein"] * scale),
            "carbs": round(m["carbs"] * scale),
            "fat": round(m["fat"] * scale),
        })

    return {
        "diet": {
            "title": diet_tpl["title"],
            "similarityScore": round(diet_score, 3),
            "meals": scaled_meals,
        },
        "workout": {
            "title": wo_tpl["title"],
            "similarityScore": round(wo_score, 3),
            "days": wo_tpl["days"],
        },
    }


@app.post("/forecast-weight")
def forecast_weight(req: ForecastRequest):
    if len(req.logs) < 2:
        return {"hasEnoughData": False, "weeklyRateKg": 0.0, "forecast": []}

    X = np.array([[item.dayOffset] for item in req.logs])
    y = np.array([item.weightKg for item in req.logs])
    model = LinearRegression()
    model.fit(X, y)

    last_day = float(max(item.dayOffset for item in req.logs))
    weekly_rate = float(model.coef_[0] * 7.0)
    forecast = []
    for week in range(1, 5):
        target_day = last_day + week * 7
        pred = float(model.predict([[target_day]])[0])
        forecast.append({"week": week, "dayOffset": target_day, "predictedWeightKg": round(pred, 1)})

    return {
        "hasEnoughData": True,
        "weeklyRateKg": round(weekly_rate, 2),
        "forecast": forecast,
    }


@app.post("/churn-score")
def churn_score(req: ChurnRequest):
    results = []
    for m in req.members:
        score = 0
        reasons = []
        pattern = "Regular"

        if m.accountAgeDays < 7:
            results.append({
                "userId": m.userId,
                "name": m.name,
                "riskScore": 0,
                "riskLevel": "Low",
                "pattern": "New",
                "checkinsLast7Days": m.checkinsLast7Days,
                "checkinsLast15Days": m.checkinsLast15Days,
                "reasons": ["New member (establishing 7-day routine)"],
            })
            continue

        if m.checkinsLast7Days >= 3:
            pattern = "Regular"
        elif m.checkinsLast7Days >= 1:
            pattern = "Light"
            score += 15
            reasons.append(f"Light attendance ({m.checkinsLast7Days} check-in(s) in last 7 days)")
        elif m.checkinsLast15Days >= 1:
            pattern = "Irregular"
            score += 35
            reasons.append(f"Irregular pattern (0 in last 7 days, {m.checkinsLast15Days} in last 15 days)")
        elif m.accountAgeDays >= 15:
            pattern = "Inactive"
            score += 55
            reasons.append("No check-ins in the last 15 days")

        if m.checkinsPrev15Days >= 4 and m.checkinsLast15Days < m.checkinsPrev15Days * 0.4:
            score += 20
            reasons.append("15-day attendance dropped compared to prior 15 days")

        if m.membershipStatus == "Expired":
            score += 25
            reasons.append("Membership expired")
        elif 0 < m.daysUntilExpiry <= 7:
            score += 10
            reasons.append(f"Membership expires in {m.daysUntilExpiry} days")

        score = min(100, score)
        level = "High" if score >= 65 else ("Medium" if score >= 35 else "Low")
        results.append({
            "userId": m.userId,
            "name": m.name,
            "riskScore": score,
            "riskLevel": level,
            "pattern": pattern,
            "checkinsLast7Days": m.checkinsLast7Days,
            "checkinsLast15Days": m.checkinsLast15Days,
            "reasons": reasons,
        })

    results.sort(key=lambda x: x["riskScore"], reverse=True)
    return {"predictions": results}
