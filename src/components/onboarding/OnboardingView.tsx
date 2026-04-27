
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronRight, ArrowLeft, Star, Target, Activity, Sparkles } from 'lucide-react';
import { UserProfile } from '../../types';
import { Language, translations } from '../../lib/i18n';

interface Props {
  onComplete: (data: Partial<UserProfile>) => void;
  lang: Language;
}

export default function OnboardingView({ onComplete, lang }: Props) {
  const t = translations[lang].onboarding;
  const isTr = lang === 'tr';
  const [step, setStep] = useState(0); // 0 is Welcome intro
  const [formData, setFormData] = useState<Partial<UserProfile>>({
    gender: 'male',
    goalType: 'maintain',
    activityLevel: 'moderate',
    language: lang
  });

  const nextStep = () => setStep(s => s + 1);
  const prevStep = () => setStep(s => s - 1);

  const calculateCalories = (data: Partial<UserProfile>) => {
    // Basic Mifflin-St Jeor Equation
    let bmr = 0;
    const { weight, height, age, gender } = data;
    if (weight && height && age) {
      if (gender === 'male') {
        bmr = 10 * weight + 6.25 * height - 5 * age + 5;
      } else {
        bmr = 10 * weight + 6.25 * height - 5 * age - 161;
      }
    }
    
    // Activity Multiplier
    const multipliers = { sedentary: 1.2, moderate: 1.5, active: 1.7 };
    let tdee = bmr * (multipliers[data.activityLevel as keyof typeof multipliers] || 1.2);
    
    // Goal Adjustment
    if (data.goalType === 'lose') tdee -= 500;
    if (data.goalType === 'gain') tdee += 300;
    
    return Math.round(tdee);
  };

  const handleFinish = () => {
    const target = calculateCalories(formData);
    onComplete({ ...formData, dailyCalorieTarget: target, onboarded: true });
  };

  if (step === 0) {
    return (
      <div className="min-h-screen bg-primary text-white p-8 flex flex-col justify-center items-center text-center relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-accent/40 via-primary to-primary"></div>
        <motion.div 
          initial={{ opacity: 0, scale: 0.8, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.8, type: "spring" }}
          className="relative z-10 flex flex-col items-center"
        >
          <div className="w-24 h-24 bg-white text-accent rounded-full flex items-center justify-center mb-8 shadow-2xl shadow-accent/50">
            <Sparkles size={40} className="animate-pulse" />
          </div>
          <h1 className="text-4xl font-bold tracking-tight mb-4">
            {isTr ? 'Aura\'ya Hoş Geldin!' : 'Welcome to Aura!'}
          </h1>
          <p className="text-white/80 text-lg mb-12 max-w-[280px]">
            {isTr 
              ? 'Sağlıklı yaşamı bir oyuna dönüştür, her gün yeni hedeflere ulaş!' 
              : 'Turn healthy living into a game, achieve new goals every day!'}
          </p>
          <button 
            onClick={nextStep}
            className="w-full max-w-[280px] bg-white text-primary rounded-full py-4 font-bold flex items-center justify-center gap-2 active:scale-95 transition-transform"
          >
            {isTr ? 'Hadi Başlayalım' : 'Let\'s Start'} <ChevronRight />
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface p-8 flex flex-col">
      <header className="mb-8">
        <div className="flex items-center justify-between mb-8">
          {step > 1 ? (
            <button onClick={prevStep} className="p-2 -ml-2 text-secondary bg-white rounded-full shadow-sm">
              <ArrowLeft size={20} />
            </button>
          ) : <div className="w-10 h-10" />}
          <div className="flex gap-2">
            {[1, 2, 3].map(i => (
              <div key={i} className={`h-2 w-8 rounded-full transition-all ${i <= step ? 'bg-accent' : 'bg-white border border-border'}`} />
            ))}
          </div>
        </div>
        <div className="bg-white p-4 rounded-3xl inline-block mb-4 shadow-sm border border-border">
          {step === 1 && <Star className="text-yellow-500" size={32} />}
          {step === 2 && <Target className="text-blue-500" size={32} />}
          {step === 3 && <Activity className="text-green-500" size={32} />}
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-primary mb-2">
          {step === 1 ? (isTr ? "Profilini oluşturalım" : "Let's build your profile") : 
           step === 2 ? (isTr ? "Hedeflerin neler?" : "What are your goals?") : 
           (isTr ? "Ne kadar aktifsin?" : "How active are you?")}
        </h1>
        <p className="text-secondary font-medium">
          {isTr ? 'Günlük hedeflerine ulaşarak XP kazan ve lig atla.' : 'Earn XP and unlock leagues by hitting your daily goals.'}
        </p>
      </header>

      <div className="flex-1">
        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-6">
              <div className="flex gap-4">
                {(['male', 'female'] as const).map(g => (
                  <button 
                    key={g}
                    onClick={() => setFormData({ ...formData, gender: g })}
                    className={`flex-1 p-5 rounded-3xl border-2 transition-all font-bold ${formData.gender === g ? 'border-accent bg-accent text-white shadow-md' : 'border-border bg-white text-primary'}`}
                  >
                     {t[g]}
                  </button>
                ))}
              </div>
              <div className="space-y-4">
                <input 
                  type="number" placeholder={t.age} 
                  className="w-full p-5 bg-white rounded-[24px] border border-border outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 font-bold text-lg text-primary placeholder:text-secondary shadow-sm transition-all"
                  onChange={e => setFormData({ ...formData, age: Number(e.target.value) })}
                />
                <input 
                  type="number" placeholder={`${t.height} (cm)`} 
                  className="w-full p-5 bg-white rounded-[24px] border border-border outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 font-bold text-lg text-primary placeholder:text-secondary shadow-sm transition-all"
                  onChange={e => setFormData({ ...formData, height: Number(e.target.value) })}
                />
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-6">
              <div className="space-y-4">
                <input 
                  type="number" placeholder={`${t.weight} (kg)`} 
                  className="w-full p-5 bg-white rounded-[24px] border border-border outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 font-bold text-lg text-primary placeholder:text-secondary shadow-sm transition-all"
                  onChange={e => setFormData({ ...formData, weight: Number(e.target.value) })}
                />
                <input 
                  type="number" placeholder={`${t.targetWeight} (kg)`} 
                  className="w-full p-5 bg-white rounded-[24px] border border-border outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 font-bold text-lg text-primary placeholder:text-secondary shadow-sm transition-all"
                  onChange={e => setFormData({ ...formData, targetWeight: Number(e.target.value) })}
                />
              </div>
              <div className="grid grid-cols-1 gap-3">
                {(['lose', 'maintain', 'gain'] as const).map(goal => (
                  <button 
                    key={goal}
                    onClick={() => setFormData({ ...formData, goalType: goal })}
                    className={`p-5 rounded-[24px] border-2 text-left font-bold transition-all ${formData.goalType === goal ? 'border-accent bg-accent text-white shadow-md' : 'border-border bg-white text-primary'}`}
                  >
                    {t[goal]}
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-6">
              <div className="grid grid-cols-1 gap-4">
                {(['sedentary', 'moderate', 'active'] as const).map(acc => (
                  <button 
                    key={acc}
                    onClick={() => setFormData({ ...formData, activityLevel: acc })}
                    className={`p-6 rounded-[24px] border-2 text-left font-bold transition-all shadow-sm ${formData.activityLevel === acc ? 'border-accent bg-accent text-white shadow-md shadow-accent/20' : 'border-border bg-white text-primary'}`}
                  >
                    <div className="capitalize">{t[acc]}</div>
                    <div className={formData.activityLevel === acc ? "text-white/80 text-sm font-medium mt-1" : "text-secondary text-sm font-medium mt-1"}>
                      {isTr 
                        ? (acc === 'sedentary' ? "Masa başı iş, az veya hiç egzersiz" : acc === 'moderate' ? "Haftada 3-5 gün hafif egzersiz" : "Haftada 6-7 gün yoğun egzersiz")
                        : (acc === 'sedentary' ? "Desk job, little to no exercise" : acc === 'moderate' ? "Light exercise 3-5 days a week" : "Hard exercise 6-7 days a week")}
                    </div>
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <button 
        onClick={step === 3 ? handleFinish : nextStep}
        className="w-full bg-primary text-white rounded-[24px] py-5 font-bold flex items-center justify-center gap-2 mt-8 shadow-lg shadow-primary/20 active:scale-[0.98] transition-transform"
      >
        {step === 3 ? (isTr ? "Maceraya Başla" : "Start Your Journey") : (isTr ? "Devam Et" : "Continue")} <ChevronRight />
      </button>
    </div>
  );
}
