
import React, { useState, useEffect, useMemo } from 'react';
import { Camera, Search, Loader2, X, Check, Utensils, History, Info, Star, Plus, Activity, Dumbbell } from 'lucide-react';
import { motion } from 'motion/react';
import { identifyFoodFromImage } from '../../services/geminiService';
import { logFood, getTodaysLogs, logExercise, getTodaysExercises } from '../../lib/firebase';
import { UserProfile, FoodLog } from '../../types';
import { foodDatabase } from '../../data/foodDatabase';

interface Props {
  onLog: (food: any) => void;
  profile: UserProfile;
}

export default function LogMealView({ onLog, profile }: Props) {
  const [logType, setLogType] = useState<'food' | 'exercise'>('food');
  
  const [search, setSearch] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [scanResult, setScanResult] = useState<any>(null);
  const [recentLogs, setRecentLogs] = useState<FoodLog[]>([]);

  const [exerciseType, setExerciseType] = useState('');
  const [exerciseDuration, setExerciseDuration] = useState('');
  const [exerciseCalories, setExerciseCalories] = useState('');
  const [recentExercises, setRecentExercises] = useState<any[]>([]);

  useEffect(() => {
    const fetchHistory = async () => {
      const logs = await getTodaysLogs(profile.uid);
      const unique = logs.filter((v, i, a) => a.findIndex(t => (t.name === v.name)) === i);
      setRecentLogs(unique);

      const exercises = await getTodaysExercises(profile.uid);
      setRecentExercises(exercises);
    };
    fetchHistory();
  }, [profile.uid, logType]);

  const searchResults = useMemo(() => {
    if (!search.trim()) return [];
    const lowerSearch = search.toLowerCase();
    return foodDatabase.filter(f => 
      f.name.toLowerCase().includes(lowerSearch) || 
      (f.nameTr && f.nameTr.toLowerCase().includes(lowerSearch))
    );
  }, [search]);

  const handleCameraClick = async () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = async (e: any) => {
      const file = e.target.files[0];
      if (file) {
        setIsScanning(true);
        const reader = new FileReader();
        reader.onloadend = async () => {
          const base64 = reader.result as string;
          try {
            const result = await identifyFoodFromImage(base64, profile.language);
            setScanResult(result);
          } catch (err) {
            console.error(err);
          } finally {
            setIsScanning(false);
          }
        };
        reader.readAsDataURL(file);
      }
    };
    input.click();
  };

  const handleLogFood = async (food: any) => {
    const name = profile.language === 'tr' && food.nameTr ? food.nameTr : food.name;
    await logFood(profile.uid, {
      name: name,
      calories: food.calories || food.cals,
      protein: food.protein || food.prot,
      carbs: food.carbs || food.carb,
      fats: food.fats || food.fat,
    });
    setSearch('');
    onLog(food);
  };

  const handleLogExercise = async () => {
    if (!exerciseType.trim() || !exerciseDuration || !exerciseCalories) return;
    
    await logExercise(profile.uid, {
      type: exerciseType,
      durationMinutes: Number(exerciseDuration),
      caloriesBurned: Number(exerciseCalories)
    });
    setExerciseType('');
    setExerciseDuration('');
    setExerciseCalories('');
    onLog({ type: 'exercise' });
  };


  return (
    <div className="p-6 pb-32 h-screen overflow-y-auto bg-surface">
      <header className="mb-6">
        <h1 className="text-3xl font-semibold tracking-tight text-primary">{profile.language === 'tr' ? 'Aktivite Ekle' : 'Log Activity'}</h1>
        <p className="text-secondary font-medium mt-1">{profile.language === 'tr' ? 'Öğününü veya egzersizini kaydet!' : 'Log your meal or workout!'}</p>
      </header>

      <div className="flex bg-surface p-1 rounded-full border border-border mb-6">
        <button 
          onClick={() => setLogType('food')}
          className={`flex-1 py-3 rounded-full font-bold text-sm tracking-widest uppercase transition-all ${logType === 'food' ? 'bg-primary text-white shadow-md' : 'text-secondary hover:text-primary'}`}
        >
          {profile.language === 'tr' ? 'Yemek' : 'Food'}
        </button>
        <button 
          onClick={() => setLogType('exercise')}
          className={`flex-1 py-3 rounded-full font-bold text-sm tracking-widest uppercase transition-all ${logType === 'exercise' ? 'bg-primary text-white shadow-md' : 'text-secondary hover:text-primary'}`}
        >
          {profile.language === 'tr' ? 'Egzersiz' : 'Exercise'}
        </button>
      </div>

      {logType === 'food' && (
        <React.Fragment>
          <div className="mb-8 p-6 bg-gradient-to-br from-accent to-secondary rounded-[32px] text-white shadow-lg shadow-accent/20 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-10">
          <Camera size={80} />
        </div>
        <h2 className="text-xl font-bold mb-2 flex items-center gap-2">
          <Star size={20} fill="currentColor" /> {profile.language === 'tr' ? 'Yapay Zeka ile Tanı' : 'AI Food Scanner'}
        </h2>
        <p className="text-white/80 text-sm mb-6 max-w-[200px] font-medium">
          {profile.language === 'tr' ? 'Yemeğinin fotoğrafını çek, kalori ve makroları otomatik hesaplayalım.' : 'Snap a photo of your meal to instantly get nutritional info.'}
        </p>
        <button 
          onClick={handleCameraClick}
          className="bg-white text-primary px-6 py-3 rounded-full font-bold flex items-center gap-2 shadow-sm active:scale-95 transition-transform"
          disabled={isScanning}
        >
          {isScanning ? <Loader2 className="animate-spin" size={18} /> : <Camera size={18} />}
          {isScanning ? (profile.language === 'tr' ? 'Analiz Ediliyor...' : 'Analyzing...') : (profile.language === 'tr' ? 'Fotoğraf Çek' : 'Scan Meal')}
        </button>
      </div>

      <div className="flex items-center gap-3 mb-8">
        <div className="flex-1 relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-secondary" size={18} />
          <input 
            type="text" 
            placeholder={profile.language === 'tr' ? "Sağlıklı bir öğün arayın..." : "Search healthy fuel..."}
            className="w-full bg-white rounded-full py-4 pl-12 pr-4 border border-border focus:ring-2 focus:ring-accent/20 outline-none transition-all placeholder:text-secondary font-bold text-sm shadow-sm"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {search.trim() && searchResults.length > 0 && (
        <div className="mb-8 space-y-3">
          <h3 className="text-sm font-bold text-secondary uppercase tracking-widest mb-3">
            {profile.language === 'tr' ? 'Arama Sonuçları' : 'Search Results'}
          </h3>
          {searchResults.map((f, i) => (
            <button 
              key={i}
              className="w-full flex items-center justify-between p-4 bg-white rounded-[24px] border border-border hover:border-accent transition-all text-left shadow-sm group"
              onClick={() => handleLogFood(f)}
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-surface rounded-2xl flex items-center justify-center text-accent group-hover:bg-accent/10 transition-colors">
                  <Utensils size={20} />
                </div>
                <div>
                  <p className="text-sm font-bold text-primary">{profile.language === 'tr' && f.nameTr ? f.nameTr : f.name}</p>
                  <p className="text-[10px] text-secondary font-bold tracking-tight uppercase mt-0.5">
                    {f.protein}g P • {f.carbs}g C • {f.fats}g F
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-sm font-black text-primary">{f.calories} kcal</span>
                <div className="w-8 h-8 rounded-full bg-surface text-accent flex items-center justify-center group-hover:bg-accent group-hover:text-white transition-colors">
                  <Plus size={16} />
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {search.trim() && searchResults.length === 0 && (
        <div className="bg-white rounded-[32px] border border-border p-8 text-center shadow-sm mb-8">
          <p className="text-sm text-secondary font-bold">
            {profile.language === 'tr' ? 'Sonuç bulunamadı...' : 'No results found...'}
          </p>
        </div>
      )}

      {!search.trim() && scanResult && (
        <motion.div 
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white border border-border rounded-[32px] p-6 mb-8 relative shadow-sm"
        >
          <button onClick={() => setScanResult(null)} className="absolute top-5 right-5 text-secondary p-1 bg-surface rounded-full">
            <X size={16} />
          </button>
          <span className="text-[10px] font-bold uppercase tracking-widest text-accent flex items-center gap-1 mb-3">
            <Star size={12} fill="currentColor" /> AI Estimate
          </span>
          <h3 className="text-2xl font-bold text-primary mb-1">{scanResult.name}</h3>
          <p className="text-secondary text-xs mb-4 flex items-center gap-1">
            <Info size={12} /> These values are AI estimations based on the image.
          </p>
          
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="bg-orange-50 p-4 rounded-2xl">
              <p className="text-[10px] font-bold uppercase text-orange-500 tracking-wider mb-1">Energy</p>
              <p className="font-bold text-orange-950 text-xl">{scanResult.calories} <span className="text-sm">kcal</span></p>
            </div>
            <div className="bg-blue-50 p-4 rounded-2xl">
              <p className="text-[10px] font-bold uppercase text-blue-500 tracking-wider mb-1">Protein</p>
              <p className="font-bold text-blue-950 text-xl">{scanResult.protein}g</p>
            </div>
          </div>

          <button 
            onClick={() => { handleLogFood(scanResult); setScanResult(null); }}
            className="w-full bg-primary text-white py-4 rounded-full font-bold flex items-center justify-center gap-2 active:scale-[0.98] transition-transform shadow-md"
          >
            <Check size={18} /> {profile.language === 'tr' ? 'Onayla ve Ekle' : 'Confirm & Log'}
          </button>
        </motion.div>
      )}

      {!search.trim() && (
        <div className="space-y-6">
          <section>
            <div className="flex items-center gap-2 mb-4 text-secondary uppercase text-[10px] font-bold tracking-widest">
              <History size={14} />
              <span>{profile.language === 'tr' ? 'Seçim Geçmişi' : 'Recent Choices'}</span>
            </div>
            
            {recentLogs.length > 0 ? (
              <div className="space-y-3">
                {recentLogs.map((f, i) => (
                  <button 
                    key={i}
                    className="w-full flex items-center justify-between p-4 bg-white rounded-[24px] border border-border hover:border-accent transition-all text-left shadow-sm group"
                    onClick={() => handleLogFood(f)}
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-surface rounded-2xl flex items-center justify-center text-accent group-hover:bg-accent/10 transition-colors">
                        <Utensils size={20} />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-primary">{f.name}</p>
                        <p className="text-[10px] text-secondary font-bold tracking-tight uppercase mt-0.5">
                          {f.protein}g P • {f.carbs}g C • {f.fats}g F
                        </p>
                      </div>
                    </div>
                    <span className="text-sm font-black text-primary">{f.calories} kcal</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-[32px] border border-border p-8 text-center shadow-sm">
                <div className="w-16 h-16 bg-surface text-secondary rounded-full flex items-center justify-center mx-auto mb-4">
                  <Utensils size={24} />
                </div>
                <h4 className="text-base font-bold text-primary mb-1">{profile.language === 'tr' ? 'Seçim geçmişin boş.' : 'Your log is empty.'}</h4>
                <p className="text-sm text-secondary">
                  {profile.language === 'tr' ? 'Öğün geçmişi oluşturmak için arama yap.' : 'Search to start building your history.'}
                </p>
              </div>
            )}
          </section>
        </div>
      )}
        </React.Fragment>
      )}

      {logType === 'exercise' && (
        <React.Fragment>
          <div className="bg-white rounded-[32px] border border-border p-6 shadow-sm mb-8">
            <h2 className="text-xl font-bold mb-6 text-primary flex items-center gap-2">
              <Dumbbell size={20} className="text-accent" />
              {profile.language === 'tr' ? 'Yeni Egzersiz Gir' : 'Log New Exercise'}
            </h2>
            <div className="space-y-4 mb-6">
              <div>
                <label className="text-xs font-bold text-secondary uppercase tracking-widest mb-2 block">
                  {profile.language === 'tr' ? 'Egzersiz Türü' : 'Exercise Type'}
                </label>
                <input 
                  type="text" 
                  value={exerciseType}
                  onChange={e => setExerciseType(e.target.value)}
                  placeholder={profile.language === 'tr' ? 'Örn: Koşu, Yüzme, Ağırlık...' : 'e.g. Running, Swimming, Lifting...'}
                  className="w-full bg-surface border border-border rounded-xl py-3 px-4 outline-none focus:ring-2 focus:ring-accent/20 font-bold text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-secondary uppercase tracking-widest mb-2 block">
                    {profile.language === 'tr' ? 'Süre (Dk)' : 'Duration (min)'}
                  </label>
                  <input 
                    type="number" 
                    value={exerciseDuration}
                    onChange={e => setExerciseDuration(e.target.value)}
                    placeholder="45"
                    className="w-full bg-surface border border-border rounded-xl py-3 px-4 outline-none focus:ring-2 focus:ring-accent/20 font-bold text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-secondary uppercase tracking-widest mb-2 block">
                    {profile.language === 'tr' ? 'Yakılan Kalori' : 'Calories Burned'}
                  </label>
                  <input 
                    type="number" 
                    value={exerciseCalories}
                    onChange={e => setExerciseCalories(e.target.value)}
                    placeholder="300"
                    className="w-full bg-surface border border-border rounded-xl py-3 px-4 outline-none focus:ring-2 focus:ring-accent/20 font-bold text-sm"
                  />
                </div>
              </div>
            </div>
            <button 
              onClick={handleLogExercise}
              disabled={!exerciseType.trim() || !exerciseDuration || !exerciseCalories}
              className="w-full bg-primary disabled:opacity-50 text-white rounded-full py-4 font-bold active:scale-[0.98] transition-transform shadow-md flex items-center justify-center gap-2"
            >
              <Check size={18} />
              {profile.language === 'tr' ? 'Kaydet' : 'Log Workout'}
            </button>
          </div>

          <div className="space-y-6">
            <section>
              <div className="flex items-center gap-2 mb-4 text-secondary uppercase text-[10px] font-bold tracking-widest">
                <History size={14} />
                <span>{profile.language === 'tr' ? 'Bugünkü Egzersizler' : 'Today\'s Exercises'}</span>
              </div>
              
              {recentExercises.length > 0 ? (
                <div className="space-y-3">
                  {recentExercises.map((ex, i) => (
                    <div key={i} className="w-full flex items-center justify-between p-4 bg-white rounded-[24px] border border-border shadow-sm">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-surface rounded-2xl flex items-center justify-center text-accent">
                          <Activity size={20} />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-primary">{ex.type}</p>
                          <p className="text-[10px] text-secondary font-bold tracking-tight uppercase mt-0.5">
                            {ex.durationMinutes} {profile.language === 'tr' ? 'dk' : 'min'}
                          </p>
                        </div>
                      </div>
                      <span className="text-sm font-black text-orange-500">-{ex.caloriesBurned} kcal</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-white rounded-[32px] border border-border p-8 text-center shadow-sm">
                  <div className="w-16 h-16 bg-surface text-secondary rounded-full flex items-center justify-center mx-auto mb-4">
                    <Activity size={24} />
                  </div>
                  <h4 className="text-base font-bold text-primary mb-1">{profile.language === 'tr' ? 'Henüz egzersiz yok.' : 'No exercises yet.'}</h4>
                  <p className="text-sm text-secondary">
                    {profile.language === 'tr' ? 'Haydi harekete geç!' : 'Get moving!'}
                  </p>
                </div>
              )}
            </section>
          </div>
        </React.Fragment>
      )}
    </div>
  );
}
