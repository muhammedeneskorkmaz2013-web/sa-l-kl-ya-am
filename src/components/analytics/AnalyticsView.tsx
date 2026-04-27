
import React, { useState, useEffect } from 'react';
import { Target, ChevronRight, Scale, Activity, Plus, X, Award, Flame } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import { saveUserProfile, logWeight, getWeightHistory, getTodaysLogs, getTodaysExercises } from '../../lib/firebase';
import { UserProfile, FoodLog } from '../../types';
import { cn } from '../../lib/utils';

interface Props {
  profile: UserProfile;
  onProfileUpdate?: (profile: UserProfile) => void;
}

export default function AnalyticsView({ profile, onProfileUpdate }: Props) {
  const isTr = profile.language === 'tr';
  // Always use empty data initially to prevent fabricating past data
  const [weightData, setWeightData] = useState<any[]>([]);
  const [showWeightModal, setShowWeightModal] = useState(false);
  const [newWeight, setNewWeight] = useState(profile.weight.toString());
  const [todayLogs, setTodayLogs] = useState<FoodLog[]>([]);
  const [todayExercises, setTodayExercises] = useState<any[]>([]);
  const [showStreakModal, setShowStreakModal] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      const history = await getWeightHistory(profile.uid);
      if (history.length > 0) {
        setWeightData(history);
      } else {
        // Zero-state initialization
        setWeightData([
          { Day: 'Today', kg: profile.weight }
        ]);
      }
      
      const logs = await getTodaysLogs(profile.uid);
      setTodayLogs(logs);
      const ex = await getTodaysExercises(profile.uid);
      setTodayExercises(ex);
    };
    fetchData();
  }, [profile.uid, profile.weight]);

  const handleLogWeight = async () => {
    const weightVal = parseFloat(newWeight);
    if (!isNaN(weightVal)) {
      const todayDate = new Date();
      const dateStr = `${todayDate.getFullYear()}-${String(todayDate.getMonth() + 1).padStart(2, '0')}-${String(todayDate.getDate()).padStart(2, '0')}`;
      const dayStr = todayDate.toLocaleDateString('tr-TR', { weekday: 'short' });
      
      // Optimistic update
      let newLogs = [...weightData];
      if (newLogs.length === 1 && newLogs[0].Day === 'Today') {
        newLogs = [{ Day: dayStr, fullDate: dateStr, kg: weightVal }];
      } else {
        const lastIndex = newLogs.length - 1;
        if (newLogs[lastIndex].fullDate === dateStr || newLogs[lastIndex].Day === 'Today') {
          newLogs[lastIndex] = { ...newLogs[lastIndex], kg: weightVal, Day: dayStr, fullDate: dateStr };
        } else {
          newLogs.push({ Day: dayStr, fullDate: dateStr, kg: weightVal });
        }
      }
      setWeightData(newLogs);
      
      // Update Firestore
      await logWeight(profile.uid, weightVal);
      
      const updatedProfile = { ...profile, weight: weightVal };
      if (onProfileUpdate) {
        onProfileUpdate(updatedProfile);
        saveUserProfile(updatedProfile);
      }
      
      setShowWeightModal(false);
    }
  };

  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const ystr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;
  
  const isActiveStreak = profile.lastLogDate === today || profile.lastLogDate === ystr;
  const displayStreak = isActiveStreak ? (profile.streak || 0) : 0;

  const eaten = todayLogs.reduce((acc, curr) => acc + curr.calories, 0);
  const burned = todayExercises.reduce((acc, curr) => acc + curr.caloriesBurned, 0);
  const netCalories = Math.max(0, eaten - burned);
  const protein = todayLogs.reduce((acc, curr) => acc + curr.protein, 0);
  const carbs = todayLogs.reduce((acc, curr) => acc + curr.carbs, 0);
  const fats = todayLogs.reduce((acc, curr) => acc + curr.fats, 0);
  const progressPercent = Math.min(100, (netCalories / profile.dailyCalorieTarget) * 100);

  return (
    <div className="p-6 pb-32 h-screen overflow-y-auto bg-surface">
      {/* Streak Modal */}
      <AnimatePresence>
        {showStreakModal && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-primary/20 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-4 sm:p-0"
            onClick={() => setShowStreakModal(false)}
          >
            <motion.div 
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              onClick={e => e.stopPropagation()}
              className="bg-white rounded-[32px] sm:rounded-[40px] p-8 w-full sm:w-[400px] shadow-2xl relative"
            >
              <button 
                onClick={() => setShowStreakModal(false)}
                className="absolute top-6 right-6 p-2 bg-surface rounded-full text-secondary hover:text-primary transition-colors"
              >
                <X size={20} />
              </button>
              
              <div className="w-16 h-16 bg-orange-100 text-orange-500 rounded-full flex items-center justify-center mb-6">
                <Flame size={32} className="fill-orange-500" />
              </div>
              
              <h2 className="text-2xl font-bold mb-2 text-primary">
                {isTr ? `${displayStreak} Günlük Seri!` : `${displayStreak} Day Streak!`}
              </h2>
              
              <p className="text-secondary font-medium mb-8">
                {isTr 
                  ? "Her gün 1 öğün veya antrenman kaydederek serini devam ettir, ekstra XP topla!" 
                  : "Keep your streak going by logging 1 meal or workout every day to earn extra XP!"}
              </p>
              
              <div className="flex gap-2">
                {[...Array(7)].map((_, i) => {
                  const dayHasPassed = i < Math.min(displayStreak, 7);
                  return (
                    <div 
                      key={i} 
                      className={`flex-1 h-2 rounded-full ${dayHasPassed ? 'bg-orange-500' : 'bg-surface'}`}
                    />
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showWeightModal && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm sm:items-center p-4"
          >
            <motion.div 
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', bounce: 0, duration: 0.4 }}
              className="w-full max-w-sm bg-white rounded-[32px] p-6 shadow-xl"
            >
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold text-primary">{isTr ? 'Kilo Kaydet' : 'Log Weight'}</h3>
                <button onClick={() => setShowWeightModal(false)} className="p-2 bg-surface rounded-full text-secondary">
                  <X size={20} />
                </button>
              </div>
              <div className="flex items-center gap-4 mb-8">
                <input 
                  type="number" 
                  value={newWeight}
                  onChange={(e) => setNewWeight(e.target.value)}
                  className="w-full p-6 text-4xl font-bold text-center bg-surface rounded-[24px] border border-border outline-none focus:border-accent text-primary"
                  step="0.1"
                />
                <span className="text-2xl font-bold text-secondary">kg</span>
              </div>
              <button 
                onClick={handleLogWeight}
                className="w-full bg-primary text-white font-bold py-5 rounded-[24px] shadow-md active:scale-95 transition-transform"
              >
                {isTr ? 'Kaydet' : 'Save Entry'}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      <header className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-primary">
            {isTr ? 'Gelişim' : 'Progress'}
          </h1>
          <p className="text-secondary font-medium mt-1">
            {isTr ? 'Yolculuğunu takip et' : 'Track your journey'}
          </p>
        </div>
        <button 
          onClick={() => setShowWeightModal(true)}
          className="w-12 h-12 bg-white border border-border shadow-sm rounded-full flex items-center justify-center text-accent active:scale-95 transition-transform"
        >
          <Plus size={24} />
        </button>
      </header>

      {/* Daily Summary */}
      <div className="bg-white rounded-[32px] p-6 shadow-sm border border-border relative overflow-hidden mb-4">
        <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
          <Award size={100} />
        </div>
        <div className="flex justify-between items-center mb-6">
          <span className="text-xs font-bold uppercase tracking-widest text-secondary">{isTr ? 'Günlük Özet (Net Kalori)' : 'Daily Summary (Net)'}</span>
          {progressPercent >= 100 ? (
            <span className="text-sm font-bold text-green-500 bg-green-50 px-2 py-1 rounded-md">{isTr ? 'Tamamlandı!' : 'Completed!'}</span>
          ) : (
            <span className="text-sm font-bold text-primary">{Math.round(netCalories)} / {profile.dailyCalorieTarget} kcal</span>
          )}
        </div>
        <div className="flex flex-col gap-6">
          <div className="relative w-full h-4 bg-surface rounded-full overflow-hidden border border-border">
            <div 
              className={cn(
                "absolute left-0 top-0 h-full rounded-full transition-all duration-1000",
                progressPercent >= 100 ? "bg-green-400" : "bg-accent"
              )}
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: isTr ? 'Protein' : 'Protein', val: `${Math.round(protein)}g`, color: 'text-blue-500', bg: 'bg-blue-50' },
              { label: isTr ? 'Karb' : 'Carbs', val: `${Math.round(carbs)}g`, color: 'text-orange-500', bg: 'bg-orange-50' },
              { label: isTr ? 'Yağ' : 'Fats', val: `${Math.round(fats)}g`, color: 'text-yellow-500', bg: 'bg-yellow-50' },
            ].map((m) => (
              <div key={m.label} className={cn("text-center rounded-2xl p-3", m.bg)}>
                <div className={cn("text-[10px] font-bold uppercase tracking-wider mb-1", m.color)}>{m.label}</div>
                <div className="text-lg font-bold text-primary">{m.val}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="bg-white p-5 rounded-[24px] border border-border shadow-sm flex flex-col justify-between">
          <p className="text-[10px] uppercase font-bold text-secondary tracking-widest mb-4">
            {isTr ? 'Şu Anki Kilon' : 'Current Mass'}
          </p>
          <div>
            <div className="flex items-baseline gap-1">
              <span className="text-[28px] font-semibold tracking-tight text-primary">{profile.weight}</span>
              <span className="text-[10px] font-bold text-secondary uppercase tracking-wider">kg</span>
            </div>
            <div className="mt-2 text-[10px] font-bold text-secondary uppercase tracking-wider">
              {isTr ? 'Başlangıç' : 'Starting weight'}
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-[24px] border border-border shadow-sm flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 p-3 opacity-10">
            <Target size={40} className="text-accent" />
          </div>
          <p className="text-[10px] uppercase font-bold text-secondary tracking-widest mb-4">
            {isTr ? 'Hedef' : 'Target'}
          </p>
          <div>
            <div className="flex items-baseline gap-1">
              <span className="text-[28px] font-semibold tracking-tight text-primary">
                {profile.targetWeight}
              </span>
              <span className="text-[10px] font-bold text-secondary uppercase tracking-wider">kg</span>
            </div>
            <div className="mt-2 text-[10px] font-bold text-accent uppercase tracking-tight">
              {isTr ? `${Math.abs(profile.weight - profile.targetWeight).toFixed(1)} kg kaldı` : `${Math.abs(profile.weight - profile.targetWeight).toFixed(1)} kg to go`}
            </div>
          </div>
        </div>
      </div>

      {/* BMI Card */}
      <div className="bg-white p-5 rounded-[24px] border border-border shadow-sm mb-8 flex items-center justify-between">
        <div>
          <p className="text-[10px] uppercase font-bold text-secondary tracking-widest mb-1">
            {isTr ? 'Vücut Kitle İndeksi (BMI)' : 'Body Mass Index (BMI)'}
          </p>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-2xl font-semibold tracking-tight text-primary">
              {profile.height > 0 ? (profile.weight / Math.pow(profile.height / 100, 2)).toFixed(1) : 0}
            </span>
          </div>
        </div>
        
        {(() => {
          const bmi = profile.height > 0 ? profile.weight / Math.pow(profile.height / 100, 2) : 0;
          let bmiClass = '';
          let bmiColor = '';
          if (bmi < 18.5) {
            bmiClass = isTr ? 'Zayıf' : 'Underweight';
            bmiColor = 'text-blue-600 bg-blue-50 border-blue-200';
          } else if (bmi < 25) {
            bmiClass = 'Normal';
            bmiColor = 'text-green-600 bg-green-50 border-green-200';
          } else if (bmi < 30) {
            bmiClass = isTr ? 'Fazla Kilolu' : 'Overweight';
            bmiColor = 'text-yellow-600 bg-yellow-50 border-yellow-200';
          } else {
            bmiClass = isTr ? 'Obez' : 'Obese';
            bmiColor = 'text-red-600 bg-red-50 border-red-200';
          }
          return (
            <div className={`px-4 py-2 rounded-xl border text-sm font-bold ${bmiColor}`}>
              {bmiClass}
            </div>
          );
        })()}
      </div>

      {/* Weight Chart with Zero State */}
      <section className="bg-white p-6 rounded-[32px] border border-border shadow-sm mb-8">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-sm font-bold uppercase tracking-widest text-secondary">
            {isTr ? 'Kilo Takibi' : 'Weight trajectory'}
          </h2>
          <div className="bg-surface border border-border rounded-xl text-[10px] font-bold uppercase tracking-widest px-3 py-1.5 text-primary">
            7 {isTr ? 'Gün' : 'Days'}
          </div>
        </div>
        
        {weightData.length <= 1 ? (
          <button 
             onClick={() => setShowWeightModal(true)}
             className="h-56 w-full flex flex-col items-center justify-center bg-surface rounded-[24px] border border-dashed border-border text-center p-6 hover:bg-surface/80 active:scale-[0.98] transition-all cursor-pointer"
          >
             <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center text-secondary mb-3 shadow-sm border border-border">
               <Scale size={20} />
             </div>
             <p className="text-sm font-bold text-primary mb-1">
               {isTr ? 'Yolculuğun başlıyor!' : 'Your journey starts now!'}
             </p>
             <p className="text-xs font-medium text-secondary">
               {isTr ? "Kilonuzu düzenli kaydederek grafiğinizi oluşturun." : "Log your weight regularly to build your chart over time."}
             </p>
          </button>
        ) : (
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weightData}>
                <defs>
                  <linearGradient id="weightGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-accent)" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="var(--color-accent)" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="0" vertical={false} stroke="var(--color-border)" />
                <XAxis 
                  dataKey="Day" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 10, fill: 'var(--color-secondary)', fontWeight: 700 }}
                  dy={12} 
                />
                <YAxis hide domain={['dataMin - 1', 'dataMax + 1']} />
                <Tooltip 
                  contentStyle={{ borderRadius: '16px', border: '1px solid var(--color-border)', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)', fontSize: '10px', fontWeight: 'bold' }}
                  cursor={{ stroke: 'var(--color-accent)', strokeWidth: 1 }}
                />
                <Area 
                  type="monotone" 
                  dataKey="kg" 
                  stroke="var(--color-accent)" 
                  strokeWidth={3} 
                  fillOpacity={1} 
                  fill="url(#weightGradient)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* Habits Card */}
      <div className="bg-gradient-to-r from-accent to-secondary p-8 rounded-[32px] text-white flex items-center justify-between mb-10 shadow-lg shadow-accent/20">
        <div>
          <h3 className="text-xl font-bold mb-1">
            {isTr ? 'Alışkanlık Zinciri' : 'Habit Streaks'}
          </h3>
          <p className="text-white/80 text-[10px] font-bold uppercase tracking-widest flex items-center gap-1.5 mt-2">
            <Activity size={12} />
            {isTr ? `Şu anki serin: ${displayStreak} gün` : `Current streak: ${displayStreak} days`}
          </p>
        </div>
        <button 
          onClick={() => setShowStreakModal(true)}
          className="bg-white text-accent p-4 rounded-full transition-all hover:scale-105 active:scale-95 shadow-sm"
        >
          <ChevronRight size={20} />
        </button>
      </div>
    </div>
  );
}
