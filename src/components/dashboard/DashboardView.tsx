
import React, { useEffect, useState } from 'react';
import { Award, Flame, Star, Activity, PlusCircle, Loader2, Shield, CheckCircle, Circle, Target, Dumbbell } from 'lucide-react';
import { cn } from '../../lib/utils';
import { getTodaysLogs, saveUserProfile, getTodaysExercises } from '../../lib/firebase';
import { UserProfile, FoodLog } from '../../types';
import { translations } from '../../lib/i18n';

interface Props {
  profile: UserProfile;
  onProfileUpdate: (profile: UserProfile) => void;
}

export default function DashboardView({ profile, onProfileUpdate }: Props) {
  const [logs, setLogs] = useState<FoodLog[]>([]);
  const [exercises, setExercises] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const isTr = profile.language === 'tr';
  const t = translations[profile.language || 'tr'].today;

  useEffect(() => {
    const fetchLogs = async () => {
      const data = await getTodaysLogs(profile.uid);
      setLogs(data);
      const exData = await getTodaysExercises(profile.uid);
      setExercises(exData);
      setLoading(false);
    };
    fetchLogs();
  }, [profile.uid]);

  const dateString = new Date().toISOString().split('T')[0];
  const storageKey = `missions_${profile.uid}_${dateString}`;
  
  const [claimedMissions, setClaimedMissions] = useState<string[]>(() => {
    const saved = localStorage.getItem(storageKey);
    return saved ? JSON.parse(saved) : [];
  });

  const [waterGlasses, setWaterGlasses] = useState<number>(() => {
    const savedWater = localStorage.getItem(`water_${profile.uid}_${dateString}`);
    return savedWater ? parseInt(savedWater, 10) : 0;
  });

  const handleClaim = (missionId: string, xpReward: number) => {
    if (claimedMissions.includes(missionId)) return;
    const newClaimed = [...claimedMissions, missionId];
    setClaimedMissions(newClaimed);
    localStorage.setItem(storageKey, JSON.stringify(newClaimed));
    
    // Grant XP
    const newXp = (profile.xp || 0) + xpReward;
    let newLeague = profile.league || 'bronze';
    
    if (newXp > 500) newLeague = 'diamond';
    else if (newXp > 200) newLeague = 'gold';
    else if (newXp > 50) newLeague = 'silver';

    const updatedProfile = { ...profile, xp: newXp, league: newLeague };
    saveUserProfile(updatedProfile);
    onProfileUpdate(updatedProfile);
  };

  const handleAddWater = () => {
    const newWater = waterGlasses + 1;
    setWaterGlasses(newWater);
    localStorage.setItem(`water_${profile.uid}_${dateString}`, newWater.toString());
  };

  const eaten = logs.reduce((acc, curr) => acc + curr.calories, 0);
  const burned = exercises.reduce((acc, curr) => acc + curr.caloriesBurned, 0);
  const netCalories = Math.max(0, eaten - burned);
  
  const progressPercent = Math.min(100, (netCalories / profile.dailyCalorieTarget) * 100);

  const protein = logs.reduce((acc, curr) => acc + curr.protein, 0);
  const carbs = logs.reduce((acc, curr) => acc + curr.carbs, 0);
  const fats = logs.reduce((acc, curr) => acc + curr.fats, 0);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="animate-spin text-primary" size={32} />
      </div>
    );
  }

  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const ystr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;
  
  const isActiveStreak = profile.lastLogDate === today || profile.lastLogDate === ystr;
  const displayStreak = isActiveStreak ? (profile.streak || 0) : 0;

  const getSmartNudges = () => {
    if (profile.reminders?.smartNudgesEnabled === false) return [];

    const nudges: { id: string; text: string; type: 'meal' | 'exercise' | 'water' }[] = [];
    const nowHours = now.getHours();
    
    const bTime = parseInt(profile.reminders?.breakfastTime?.split(':')[0] || '8');
    const lTime = parseInt(profile.reminders?.lunchTime?.split(':')[0] || '13');
    const dTime = parseInt(profile.reminders?.dinnerTime?.split(':')[0] || '19');
    const wTime = parseInt(profile.reminders?.workoutTime?.split(':')[0] || '18');

    const hasLoggedFoodRecently = logs.some(l => {
      const logTime = l.timestamp?.seconds ? new Date(l.timestamp.seconds * 1000) : new Date();
      return Math.abs(nowHours - logTime.getHours()) < 2;
    });
    
    if (nowHours >= bTime && nowHours < lTime && logs.length === 0) {
      nudges.push({ id: 'breakfast', text: isTr ? "Kahvaltını henüz kaydetmedin!" : "You haven't logged breakfast yet!", type: 'meal' });
    }
    if (nowHours >= lTime && nowHours < dTime && logs.length <= 1 && !hasLoggedFoodRecently) {
      nudges.push({ id: 'lunch', text: isTr ? 'Öğle yemeği zamanı geldi mi?' : 'Is it time for lunch?', type: 'meal' });
    }
    if (nowHours >= dTime && logs.length <= 2 && !hasLoggedFoodRecently) {
      nudges.push({ id: 'dinner', text: isTr ? 'Akşam yemeğini kaydetmeyi unutma!' : 'Don\'t forget to log your dinner!', type: 'meal' });
    }

    if (nowHours >= wTime && exercises.length === 0) {
      nudges.push({ id: 'workout', text: isTr ? 'Günün antrenmanı seni bekliyor!' : 'Your daily workout awaits!', type: 'exercise' });
    }

    const hasHighWaterFood = logs.some(l => 
      ['soup', 'çorba', 'watermelon', 'karpuz', 'cucumber', 'salatalık', 'salad', 'salata'].some(kw => l.name.toLowerCase().includes(kw))
    );

    if (waterGlasses < 4 && nowHours >= 14 && !hasHighWaterFood) {
      nudges.push({ id: 'water', text: isTr ? 'Su içmeyi ihmal etme!' : 'Keep up the hydration!', type: 'water' });
    }

    return nudges;
  };

  const activeNudges = getSmartNudges();

  return (
    <div className="p-6 pb-32">
      {/* Gamification Top Bar */}
      <div className="flex items-center justify-between bg-white rounded-full p-2 pl-4 pr-2 shadow-sm border border-border mb-8">
        <div className="flex items-center gap-4">
          <div className={`flex items-center gap-1.5 font-bold ${displayStreak > 0 ? 'text-orange-500' : 'text-gray-400'}`}>
            <Flame size={18} className={displayStreak > 0 ? "fill-orange-500" : "fill-gray-400"} />
            <span>{displayStreak}</span>
          </div>
          <div className="flex items-center gap-1.5 font-bold text-yellow-500">
            <Star size={18} className="fill-yellow-500" />
            <span>{profile.xp || 0}</span>
          </div>
        </div>
        <div className="flex items-center gap-2 bg-surface px-3 py-1.5 rounded-full border border-border">
          <Shield size={16} className="text-secondary" />
          <span className="text-xs font-bold text-primary uppercase tracking-widest">{profile.league || 'Bronze'}</span>
        </div>
      </div>

      <header className="mb-8">
        <h1 className="text-3xl font-semibold tracking-tight text-primary">
          {isTr ? `Merhaba ${profile.displayName.split(' ')[0]} 👋` : `Hey ${profile.displayName.split(' ')[0]} 👋`}
        </h1>
        <p className="text-secondary font-medium mt-1">
          {isTr ? 'Bugün hedeflerine ulaşalım!' : "Let's reach your goals today!"}
        </p>
      </header>

      <div className="flex flex-col gap-6">

        {activeNudges.length > 0 && (
          <div className="space-y-3">
            {activeNudges.map(nudge => (
              <div key={nudge.id} className="bg-accent/10 border border-accent/20 rounded-[24px] p-4 flex gap-4 items-center">
                <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-accent shadow-sm shrink-0">
                   {nudge.type === 'meal' ? <Target size={20} /> : nudge.type === 'exercise' ? <Dumbbell size={20} /> : <Circle size={20} className="fill-blue-400 text-blue-400" />}
                </div>
                <p className="text-sm font-bold text-primary capitalize leading-tight">
                  {nudge.text}
                </p>
              </div>
            ))}
          </div>
        )}

        {/* Energy Budget - Gamified */}
        <div className="bg-white rounded-[32px] p-6 shadow-sm border border-border relative overflow-hidden">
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
                { label: isTr ? 'Protein' : 'Protein', val: `${protein}g`, target: 120, color: 'text-blue-500', bg: 'bg-blue-50' },
                { label: isTr ? 'Karb' : 'Carbs', val: `${carbs}g`, target: 200, color: 'text-orange-500', bg: 'bg-orange-50' },
                { label: isTr ? 'Yağ' : 'Fats', val: `${fats}g`, target: 60, color: 'text-yellow-500', bg: 'bg-yellow-50' },
              ].map((m) => (
                <div key={m.label} className={cn("text-center rounded-2xl p-3", m.bg)}>
                  <div className={cn("text-[10px] font-bold uppercase tracking-wider mb-1", m.color)}>{m.label}</div>
                  <div className="text-lg font-bold text-primary">{m.val}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Daily Missions */}
        <div className="bg-white rounded-[32px] p-6 shadow-sm border border-border">
          <div className="flex items-center gap-2 mb-4">
            <Target size={20} className="text-secondary" />
            <h3 className="text-lg font-bold text-primary">{isTr ? 'Günlük Görevler' : 'Daily Missions'}</h3>
          </div>
          <div className="space-y-3">
            {[
              { id: '3_meals', label: isTr ? '3 öğün kaydet' : 'Log 3 meals', target: 3, current: logs.length, xp: 50 },
              { id: 'protein_goal', label: isTr ? 'Protein hedefine ulaş' : 'Hit protein goal', target: 120, current: protein, xp: 100 },
              { id: 'water_2l', label: isTr ? '2L su iç' : 'Drink 2L water', target: 8, current: waterGlasses, xp: 20 },
            ].map(mission => {
              const isCompleted = mission.current >= mission.target;
              const isClaimed = claimedMissions.includes(mission.id);
              
              return (
                <div key={mission.id} className="flex items-center justify-between p-4 bg-surface rounded-[24px] border border-border">
                  <div className="flex items-center gap-3">
                    <div className={cn(
                      "transition-colors",
                      isCompleted ? "text-green-500" : "text-secondary"
                    )}>
                      {isCompleted ? <CheckCircle size={24} /> : <Circle size={24} />}
                    </div>
                    <div>
                      <p className={cn("text-sm font-bold", isCompleted && !isClaimed ? "text-primary" : "text-secondary")}>
                        {mission.label}
                      </p>
                      <p className="text-[10px] text-secondary font-bold uppercase tracking-wider">
                        {Math.min(mission.current, mission.target)} / {mission.target} {mission.id === 'water_2l' ? (isTr ? 'bardak' : 'glasses') : ''}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    {mission.id === 'water_2l' && !isCompleted && (
                      <button 
                        onClick={handleAddWater}
                        className="w-8 h-8 rounded-full bg-blue-100 text-blue-500 flex items-center justify-center font-bold text-lg leading-none pb-0.5 active:scale-95"
                      >
                        +
                      </button>
                    )}
                    {isCompleted && !isClaimed ? (
                      <button 
                        onClick={() => handleClaim(mission.id, mission.xp)}
                        className="bg-yellow-500 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-sm active:scale-95 transition-transform"
                      >
                        {isTr ? `Al ${mission.xp} XP` : `Claim ${mission.xp} XP`}
                      </button>
                    ) : (
                      <span className={cn(
                        "text-xs font-bold px-2 py-1 rounded-md",
                        isClaimed ? "bg-green-50 text-green-600" : "bg-white text-yellow-500 border border-yellow-200"
                      )}>
                        {isClaimed ? (isTr ? 'Alındı' : 'Claimed') : `+${mission.xp} XP`}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Activity Feed */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xs font-bold uppercase tracking-widest text-secondary">{t.activity}</h3>
          </div>
          <div className="space-y-3">
            {[...logs.map(l => ({...l, isExercise: false})), ...exercises.map(e => ({...e, isExercise: true}))].sort((a: any, b: any) => {
              const aTime = a.timestamp?.seconds || 0;
              const bTime = b.timestamp?.seconds || 0;
              return bTime - aTime;
            }).length > 0 ? [...logs.map(l => ({...l, isExercise: false})), ...exercises.map(e => ({...e, isExercise: true}))].sort((a: any, b: any) => {
              const aTime = a.timestamp?.seconds || 0;
              const bTime = b.timestamp?.seconds || 0;
              return bTime - aTime;
            }).map((item: any) => (
              <div key={item.id} className="flex items-center justify-between p-4 bg-white rounded-[24px] border border-border shadow-sm group transition-all hover:border-accent">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-surface flex items-center justify-center text-accent">
                    {item.isExercise ? <Dumbbell size={20} /> : <Activity size={20} />}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-primary">{item.isExercise ? item.type : item.name}</p>
                    <p className="text-[10px] text-secondary font-bold tracking-tight uppercase mt-0.5">
                      {item.isExercise ? `${item.durationMinutes} ${isTr ? 'dk' : 'min'}` : `${item.protein}g P • ${item.carbs}g C • ${item.fats}g F`}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <span className={cn("text-sm font-black tracking-tight block", item.isExercise ? "text-orange-500" : "text-primary")}>
                    {item.isExercise ? '-' : ''}{item.isExercise ? item.caloriesBurned : item.calories} kcal
                  </span>
                  <span className="text-[10px] font-bold text-yellow-500">+{item.isExercise ? '15' : '10'} XP</span>
                </div>
              </div>
            )) : (
               <div className="p-8 text-center bg-white border border-border rounded-[32px] shadow-sm">
                 <div className="w-16 h-16 bg-surface text-secondary rounded-full flex items-center justify-center mx-auto mb-4">
                   <Activity size={24} />
                 </div>
                 <h4 className="text-base font-bold text-primary mb-1">
                   {displayStreak > 0 ? (isTr ? "Seriyi Devam Ettir" : "Keep The Momentum Going") : (isTr ? "Yeni Bir Seriye Başla" : "Start a New Streak")}
                 </h4>
                 <p className="text-sm text-secondary">
                   {displayStreak > 0 
                     ? (isTr ? "Günün serisini güvenceye almak için bir öğün kaydet ve 10 XP kazan!" : "Log a meal to earn 10 XP and secure your streak for today!") 
                     : (isTr ? "Serine başlamak ve 10 XP kazanmak için ilk öğününü kaydet!" : "Log your first meal to earn 10 XP and start your streak!")}
                 </p>
               </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
