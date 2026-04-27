import React, { useState, useEffect } from 'react';
import { User, ChevronRight, ArrowLeft, Loader2, Calendar, Share } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { UserProfile } from '../../types';
import { auth, saveUserProfile, submitFeedback, getLeaderboard } from '../../lib/firebase';
import Markdown from 'react-markdown';
import { GoogleGenAI } from '@google/genai';

interface Props {
  profile: UserProfile;
  lang: 'en' | 'tr';
  setLang: (lang: 'en' | 'tr') => void;
  onLogout: () => void;
  onProfileUpdate: (profile: UserProfile) => void;
}

export default function ProfileView({ profile, lang, setLang, onLogout, onProfileUpdate }: Props) {
  const [activeScreen, setActiveScreen] = useState<'main' | 'biometrics' | 'targets' | 'league' | 'terms' | 'feedback' | 'reminders'>('main');
  const [isGeneratingDiet, setIsGeneratingDiet] = useState(false);
  const [dietPlan, setDietPlan] = useState('');
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false);
  const [feedbackSuccess, setFeedbackSuccess] = useState(false);
  
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const [leaderboardData, setLeaderboardData] = useState<any[]>([]);

  useEffect(() => {
    if (activeScreen === 'league') {
      const fetchLeaderboard = async () => {
        setLeaderboardLoading(true);
        const data = await getLeaderboard(profile.league || 'bronze');
        setLeaderboardData(data);
        setLeaderboardLoading(false);
      };
      fetchLeaderboard();
    }
  }, [activeScreen, profile.league]);

  const isTr = lang === 'tr';

  const handleShare = async () => {
    const text = isTr 
      ? `Diyetgo'da ${profile.league.toUpperCase()} ligine ulaştım ve ${profile.xp} XP topladım! Sen de bana katıl!` 
      : `I reached ${profile.league.toUpperCase()} league with ${profile.xp} XP on Diyetgo! Join me!`;
      
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Diyetgo',
          text: text,
          url: window.location.href,
        });
      } catch (err) {
        console.error('Error sharing:', err);
      }
    } else {
      // Fallback to clipboard
      try {
        await navigator.clipboard.writeText(`${text} ${window.location.href}`);
        alert(isTr ? 'Panoya kopyalandı!' : 'Copied to clipboard!');
      } catch (err) {
        console.error('Error copying:', err);
      }
    }
  };

  const generateDietPlan = async () => {
    setIsGeneratingDiet(true);
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      // In a real app we would use our geminiService, but since we need a completely custom prompt
      const ai = new GoogleGenAI({ apiKey });
      
      const prompt = isTr 
        ? `Lütfen aşağıdaki özelliklere sahip bir kullanıcı için 1 haftalık detaylı bir diyet programı oluştur: 
          Yaş: ${profile.age}, Kilo: ${profile.weight}kg, Boy: ${profile.height}cm, Cinsiyet: ${profile.gender}.
          Günlük kalori hedefi: ${profile.dailyCalorieTarget} kcal. 
          Hedef türü: ${profile.goalType}. Aktivite seviyesi: ${profile.activityLevel}.
          Pazartesiden Pazara kadar her gün için kahvaltı, öğle yemeği, akşam yemeği ve bir ara öğün içeren yapılandırılmış bir plan ver. Markdown formatında olsun.`
        : `Please create a detailed 1-week diet program for a user with these characteristics:
          Age: ${profile.age}, Weight: ${profile.weight}kg, Height: ${profile.height}cm, Gender: ${profile.gender}.
          Daily calorie target: ${profile.dailyCalorieTarget} kcal.
          Goal type: ${profile.goalType}. Activity level: ${profile.activityLevel}.
          Provide a structured plan containing breakfast, lunch, dinner, and a snack for each day from Monday to Sunday. Format in Markdown.`;

      const result = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [prompt]
      });
      setDietPlan(result.text || (isTr ? 'Plan oluşturulamadı.' : 'Could not generate plan.'));
    } catch (e) {
      console.error(e);
      setDietPlan(isTr ? 'Diyet planı alınırken bir hata oluştu. Lütfen tekrar deneyin.' : 'An error occurred fetching the diet plan. Please try again.');
    } finally {
      setIsGeneratingDiet(false);
    }
  };

  const handleUpdateBiometrics = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const weight = Number(data.get('weight'));
    const targetWeight = Number(data.get('targetWeight'));
    const height = Number(data.get('height'));
    // update
    const updated = { ...profile, weight, targetWeight, height };
    saveUserProfile(updated);
    onProfileUpdate(updated);
    setActiveScreen('main');
  };

  const handleUpdateTargets = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const dailyCalorieTarget = Number(data.get('calories'));
    const updated = { ...profile, dailyCalorieTarget };
    saveUserProfile(updated);
    onProfileUpdate(updated);
    setActiveScreen('main');
  };

  const handleUpdateReminders = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const updated = {
      ...profile,
      reminders: {
        breakfastTime: data.get('breakfastTime') as string,
        lunchTime: data.get('lunchTime') as string,
        dinnerTime: data.get('dinnerTime') as string,
        workoutTime: data.get('workoutTime') as string,
        waterIntervalMinutes: Number(data.get('waterIntervalMinutes')),
        smartNudgesEnabled: data.get('smartNudgesEnabled') === 'on'
      }
    };
    saveUserProfile(updated);
    onProfileUpdate(updated);
    setActiveScreen('main');
  };

  const handleFeedbackSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmittingFeedback(true);
    const data = new FormData(e.currentTarget);
    const type = data.get('type') as 'bug' | 'feature';
    const message = data.get('message') as string;

    if (message && type) {
      await submitFeedback(profile.uid, type, message);
      setFeedbackSuccess(true);
      setTimeout(() => {
        setFeedbackSuccess(false);
        setActiveScreen('main');
      }, 2000);
    }
    setIsSubmittingFeedback(false);
  };

  if (activeScreen === 'biometrics') {
    return (
      <div className="p-6 h-full overflow-y-auto w-full max-w-md mx-auto">
        <button onClick={() => setActiveScreen('main')} className="p-2 mb-6 text-secondary bg-white rounded-full shadow-sm">
          <ArrowLeft size={20} />
        </button>
        <h2 className="text-2xl font-bold mb-6 text-primary">{isTr ? 'Biyometrik Veriler' : 'Biometrics'}</h2>
        
        <form onSubmit={handleUpdateBiometrics} className="space-y-4">
          <div className="space-y-2">
            <label className="text-xs font-bold text-secondary uppercase tracking-wider">{isTr ? 'Kilo (kg)' : 'Weight (kg)'}</label>
            <input name="weight" type="number" defaultValue={profile.weight} className="w-full p-4 bg-white rounded-[24px] border border-border outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 font-bold text-primary shadow-sm" />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-bold text-secondary uppercase tracking-wider">{isTr ? 'Hedef Kilo (kg)' : 'Target Weight (kg)'}</label>
            <input name="targetWeight" type="number" defaultValue={profile.targetWeight} className="w-full p-4 bg-white rounded-[24px] border border-border outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 font-bold text-primary shadow-sm" />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-bold text-secondary uppercase tracking-wider">{isTr ? 'Boy (cm)' : 'Height (cm)'}</label>
            <input name="height" type="number" defaultValue={profile.height} className="w-full p-4 bg-white rounded-[24px] border border-border outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 font-bold text-primary shadow-sm" />
          </div>
          
          <button type="submit" className="w-full bg-primary text-white rounded-[24px] py-4 mt-8 font-bold active:scale-[0.98] transition-transform shadow-md">
            {isTr ? 'Kaydet' : 'Save'}
          </button>
        </form>
      </div>
    );
  }

  if (activeScreen === 'targets') {
    return (
      <div className="p-6 h-full overflow-y-auto w-full max-w-md mx-auto pb-32">
        <button onClick={() => setActiveScreen('main')} className="p-2 mb-6 text-secondary bg-white rounded-full shadow-sm">
          <ArrowLeft size={20} />
        </button>
        <h2 className="text-2xl font-bold mb-6 text-primary">{isTr ? 'Günlük Hedefler ve Diyet' : 'Daily Targets & Diet'}</h2>
        
        <form onSubmit={handleUpdateTargets} className="space-y-4 mb-8">
          <div className="space-y-2">
            <label className="text-xs font-bold text-secondary uppercase tracking-wider">{isTr ? 'Günlük Kalori Hedefi (kcal)' : 'Daily Calorie Target (kcal)'}</label>
            <input name="calories" type="number" defaultValue={profile.dailyCalorieTarget} className="w-full p-4 bg-white rounded-[24px] border border-border outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 font-bold text-primary shadow-sm" />
          </div>
          <button type="submit" className="w-full bg-primary text-white rounded-[24px] py-4 font-bold active:scale-[0.98] transition-transform shadow-md">
            {isTr ? 'Güncelle' : 'Update Target'}
          </button>
        </form>

        <div className="bg-white rounded-[32px] p-6 border border-border shadow-sm">
          <div className="w-12 h-12 bg-accent/10 rounded-[20px] flex items-center justify-center text-accent mb-4">
            <Calendar size={24} />
          </div>
          <h3 className="text-lg font-bold text-primary mb-2">{isTr ? 'Kişiselleştirilmiş 1 Haftalık Diyet Planı' : 'Personalized 1-Week Diet Plan'}</h3>
          <p className="text-sm text-secondary mb-6 line-clamp-3">
             {isTr ? 'Boy, kilo ve hedefine göre yapay zeka tarafından 1 haftalık bir diyet programı oluşturulmasını iste.' : 'Request an AI-generated 1-week diet program based on your height, weight and goals.'}
          </p>

          {!dietPlan && (
            <button 
              onClick={generateDietPlan}
              disabled={isGeneratingDiet}
              className="w-full bg-accent text-white rounded-[24px] py-4 font-bold active:scale-[0.98] transition-transform shadow-md flex items-center justify-center gap-2"
            >
              {isGeneratingDiet ? <Loader2 size={20} className="animate-spin" /> : null}
              {isTr ? (isGeneratingDiet ? 'Oluşturuluyor...' : 'Planı Oluştur') : (isGeneratingDiet ? 'Generating...' : 'Generate Plan')}
            </button>
          )}

          {dietPlan && (
             <div className="mt-6 bg-surface p-5 rounded-[24px] border border-border text-sm markdown-body overflow-x-hidden text-primary">
               <Markdown>{dietPlan}</Markdown>
             </div>
          )}
        </div>
      </div>
    );
  }

  if (activeScreen === 'league') {
    return (
      <div className="p-6 h-full overflow-y-auto w-full max-w-md mx-auto">
        <button onClick={() => setActiveScreen('main')} className="p-2 mb-6 text-secondary bg-white rounded-full shadow-sm">
          <ArrowLeft size={20} />
        </button>
        <h2 className="text-2xl font-bold mb-6 text-primary">{isTr ? 'Lig ve Sıralama' : 'League Rankings'}</h2>
        
        <div className="text-center p-8 bg-white border border-border shadow-sm rounded-[32px] mb-6 relative">
          <div className="text-6xl mb-4 font-bold uppercase tracking-widest text-accent">
            {profile.league.toUpperCase()}
          </div>
          <p className="text-secondary font-medium mb-6">
             {isTr ? `${profile.xp} XP topladın.` : `You have collected ${profile.xp} XP.`}
          </p>
          <button 
            onClick={handleShare}
            className="mx-auto flex items-center gap-2 bg-accent/10 text-accent px-5 py-2.5 rounded-full font-bold active:scale-95 transition-transform"
          >
            <Share size={18} />
            {isTr ? 'Paylaş' : 'Share'}
          </button>
        </div>

        <div className="mb-8">
          <div className="bg-white rounded-[32px] p-6 border border-border shadow-sm">
            <h3 className="text-lg font-bold text-primary mb-4">{isTr ? 'Aylık Liderlik Tablosu' : 'Monthly Leaderboard'}</h3>
            
            {leaderboardLoading ? (
              <div className="py-8 flex justify-center text-accent">
                <Loader2 className="animate-spin" size={32} />
              </div>
            ) : (
              <div className="space-y-3">
                {leaderboardData.map((user, index) => {
                  const isCurrent = user.userId === profile.uid;
                  return (
                    <div key={user.userId} className={`flex items-center p-4 rounded-[24px] border border-border shadow-sm ${isCurrent ? 'bg-accent/10 border-accent/20' : 'bg-surface'}`}>
                      <div className="w-8 font-bold text-secondary text-sm">
                        #{index + 1}
                      </div>
                      <div className="w-8 h-8 rounded-full overflow-hidden bg-white shrink-0 border border-border">
                        {user.photoURL ? (
                          <img src={user.photoURL} alt="avatar" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-gray-100 text-gray-500 font-bold text-xs">
                            {user.displayName?.charAt(0) || '?'}
                          </div>
                        )}
                      </div>
                      <div className="flex-1 flex justify-between items-center ml-3">
                        <div className="font-bold text-primary flex flex-col">
                          <span>{user.displayName || 'User'} {isCurrent && <span className="text-xs ml-1 bg-accent/20 text-accent px-2 py-0.5 rounded-full">{isTr ? 'Sen' : 'You'}</span>}</span>
                          {user.streak > 0 && <span className="text-xs text-secondary font-medium mt-0.5 flex items-center gap-1"><span className="text-orange-500">🔥</span> {user.streak} {isTr ? 'Gün' : 'Days'}</span>}
                        </div>
                        <div className="font-black text-accent">{user.xp} <span className="text-[10px] text-secondary">XP</span></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="text-center p-6 bg-white border border-border shadow-sm rounded-[32px]">
          <div className="flex flex-col gap-2 text-left">
            <div className="text-xs font-bold text-secondary uppercase tracking-widest">{isTr ? 'Nasıl XP Kazanılır?' : 'How to earn XP?'}</div>
            <div className="bg-surface p-4 border border-border rounded-[20px] text-sm font-bold text-primary">
               {isTr ? '• Öğün kaydet (+10 XP)' : '• Log a meal (+10 XP)'}
            </div>
            <div className="bg-surface p-4 border border-border rounded-[20px] text-sm font-bold text-primary">
               {isTr ? '• Kalori hedefini tuttur (+50 XP)' : '• Hit daily calorie target (+50 XP)'}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (activeScreen === 'terms') {
    return (
      <div className="p-6 h-full overflow-y-auto w-full max-w-md mx-auto">
        <button onClick={() => setActiveScreen('main')} className="p-2 mb-6 text-secondary bg-white rounded-full shadow-sm">
          <ArrowLeft size={20} />
        </button>
        <h2 className="text-2xl font-bold mb-6 text-primary">{isTr ? 'Kullanım Koşulları ve Gizlilik' : 'Terms & Privacy'}</h2>
        <div className="bg-white p-6 border border-border rounded-[32px] shadow-sm text-sm text-secondary font-medium space-y-4">
          <p>{isTr ? 'Aura, beslenme takibi uygulamasıdır. Verileriniz Firebase veritabanımız üzerinde güvenle saklanır.' : 'Aura is a nutrition tracking application. Your data is stored securely on our Firebase database.'}</p>
          <p>{isTr ? 'Yapay zeka analizleri Gemini teknolojisi ile yapılmaktadır. Yüklediğiniz yemek fotoğrafları analiz edilmek üzere Google sunucularına gönderilir.' : 'AI analysis is done with Gemini technology. Food photos you upload are sent to Google servers for analysis.'}</p>
        </div>
      </div>
    );
  }

  if (activeScreen === 'reminders') {
    return (
      <div className="p-6 h-full overflow-y-auto w-full max-w-md mx-auto pb-32">
        <button onClick={() => setActiveScreen('main')} className="p-2 mb-6 text-secondary bg-white rounded-full shadow-sm">
          <ArrowLeft size={20} />
        </button>
        <h2 className="text-2xl font-bold mb-6 text-primary">{isTr ? 'Hatırlatıcılar' : 'Reminders & Nudges'}</h2>
        
        <form onSubmit={handleUpdateReminders} className="space-y-4 mb-8">
          <div>
            <label className="text-xs font-bold text-secondary uppercase tracking-widest mb-2 block">{isTr ? 'Akıllı Nudge' : 'Smart Nudges'}</label>
            <div className="flex items-center gap-3 bg-white p-4 rounded-[24px] border border-border shadow-sm">
              <input 
                type="checkbox" 
                name="smartNudgesEnabled" 
                defaultChecked={profile.reminders?.smartNudgesEnabled !== false}
                className="w-5 h-5 accent-accent"
              />
              <span className="text-sm font-bold text-primary">{isTr ? 'Akıllı Nudge Açık' : 'Enable Smart Nudges'}</span>
            </div>
            <p className="text-xs text-secondary mt-2 px-2">
              {isTr ? 'Mevcut hedeflerine ve kayıtlarına göre dinamik hatırlatıcılar al.' : 'Get dynamic reminders based on your current goals and logs.'}
            </p>
          </div>

          <div className="space-y-4 bg-white p-6 rounded-[32px] border border-border shadow-sm">
            <div>
              <label className="text-xs font-bold text-secondary uppercase tracking-widest mb-2 block">{isTr ? 'Kahvaltı Saati' : 'Breakfast Time'}</label>
              <input type="time" name="breakfastTime" defaultValue={profile.reminders?.breakfastTime || '08:00'} className="w-full bg-surface border border-border rounded-xl py-3 px-4 outline-none focus:ring-2 focus:ring-accent/20 font-bold" />
            </div>
            <div>
              <label className="text-xs font-bold text-secondary uppercase tracking-widest mb-2 block">{isTr ? 'Öğle Yemeği Saati' : 'Lunch Time'}</label>
              <input type="time" name="lunchTime" defaultValue={profile.reminders?.lunchTime || '13:00'} className="w-full bg-surface border border-border rounded-xl py-3 px-4 outline-none focus:ring-2 focus:ring-accent/20 font-bold" />
            </div>
            <div>
              <label className="text-xs font-bold text-secondary uppercase tracking-widest mb-2 block">{isTr ? 'Akşam Yemeği Saati' : 'Dinner Time'}</label>
              <input type="time" name="dinnerTime" defaultValue={profile.reminders?.dinnerTime || '19:00'} className="w-full bg-surface border border-border rounded-xl py-3 px-4 outline-none focus:ring-2 focus:ring-accent/20 font-bold" />
            </div>
          </div>

          <div className="space-y-4 bg-white p-6 rounded-[32px] border border-border shadow-sm">
             <div>
              <label className="text-xs font-bold text-secondary uppercase tracking-widest mb-2 block">{isTr ? 'Su Hatırlatma Aralığı (dk)' : 'Water Interval (min)'}</label>
              <input type="number" name="waterIntervalMinutes" defaultValue={profile.reminders?.waterIntervalMinutes || 60} placeholder="60" className="w-full bg-surface border border-border rounded-xl py-3 px-4 outline-none focus:ring-2 focus:ring-accent/20 font-bold" />
            </div>
            <div>
              <label className="text-xs font-bold text-secondary uppercase tracking-widest mb-2 block">{isTr ? 'Egzersiz Saati' : 'Workout Time'}</label>
              <input type="time" name="workoutTime" defaultValue={profile.reminders?.workoutTime || '18:00'} className="w-full bg-surface border border-border rounded-xl py-3 px-4 outline-none focus:ring-2 focus:ring-accent/20 font-bold" />
            </div>
          </div>

          <button type="submit" className="w-full bg-primary text-white rounded-full py-4 font-bold active:scale-[0.98] transition-transform shadow-md mt-4">
            {isTr ? 'Kaydet' : 'Save Changes'}
          </button>
        </form>
      </div>
    );
  }

  if (activeScreen === 'feedback') {
    return (
      <div className="p-6 h-full overflow-y-auto w-full max-w-md mx-auto">
        <button onClick={() => { setActiveScreen('main'); setFeedbackSuccess(false); }} className="p-2 mb-6 text-secondary bg-white rounded-full shadow-sm">
          <ArrowLeft size={20} />
        </button>
        <h2 className="text-2xl font-bold mb-6 text-primary">{isTr ? 'Geri Bildirim' : 'Feedback'}</h2>
        
        {feedbackSuccess ? (
          <div className="bg-green-50 text-green-700 p-6 rounded-[32px] border border-green-200 text-center font-bold">
            {isTr ? 'Geri bildiriminiz için teşekkürler!' : 'Thank you for your feedback!'}
          </div>
        ) : (
          <form onSubmit={handleFeedbackSubmit} className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-bold text-secondary uppercase tracking-wider">{isTr ? 'Geri Bildirim Türü' : 'Feedback Type'}</label>
              <select name="type" className="w-full p-4 bg-white rounded-[24px] border border-border outline-none focus:border-accent font-bold text-primary shadow-sm appearance-none">
                <option value="bug">{isTr ? 'Hata Bildir (Bug)' : 'Report Bug'}</option>
                <option value="feature">{isTr ? 'Özellik Önerisi (Feature)' : 'Suggest Feature'}</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold text-secondary uppercase tracking-wider">{isTr ? 'Mesajınız' : 'Message'}</label>
              <textarea name="message" required rows={5} className="w-full p-4 bg-white rounded-[24px] border border-border outline-none focus:border-accent font-medium text-primary shadow-sm resize-none" placeholder={isTr ? 'Lütfen detaylı şekilde açıklayın...' : 'Please describe in detail...'} />
            </div>
            <button type="submit" disabled={isSubmittingFeedback} className="w-full bg-primary text-white rounded-[24px] py-4 mt-4 font-bold active:scale-[0.98] transition-transform shadow-md flex items-center justify-center gap-2">
              {isSubmittingFeedback && <Loader2 size={20} className="animate-spin" />}
              {isTr ? (isSubmittingFeedback ? 'Gönderiliyor...' : 'Gönder') : (isSubmittingFeedback ? 'Submitting...' : 'Submit')}
            </button>
          </form>
        )}
      </div>
    );
  }

  return (
    <div className="p-10 pb-32 h-full overflow-y-auto flex flex-col items-center">
      <div className="w-24 h-24 rounded-[32px] bg-surface mb-6 flex items-center justify-center text-primary border border-border shadow-sm">
        <User size={40} />
      </div>
      <h2 className="text-2xl font-bold mb-1">{profile.displayName}</h2>
      <p className="text-secondary text-sm mb-10 font-bold">{profile.email}</p>
      <div className="w-full space-y-4">
        <div className="flex gap-2 p-1 bg-surface rounded-full border border-border mb-4">
          {(['tr', 'en'] as const).map(l => (
            <button 
              key={l}
              onClick={() => {
                setLang(l);
                saveUserProfile({ ...profile, language: l });
                onProfileUpdate({ ...profile, language: l });
              }}
              className={`flex-1 py-3 rounded-full text-[10px] font-bold uppercase tracking-widest transition-all ${lang === l ? 'bg-primary text-white shadow-sm' : 'text-secondary hover:text-primary'}`}
            >
              {l === 'tr' ? 'Türkçe' : 'English'}
            </button>
          ))}
        </div>
        
        <button onClick={() => setActiveScreen('biometrics')} className="w-full p-5 bg-white rounded-[24px] text-left font-bold text-sm flex justify-between items-center border border-border shadow-sm active:scale-[0.98] transition-transform">
          {isTr ? 'Biyometrik Veriler' : 'Biometrics'}
          <ChevronRight size={18} className="text-secondary" />
        </button>
        <button onClick={() => setActiveScreen('targets')} className="w-full p-5 bg-white rounded-[24px] text-left font-bold text-sm flex justify-between items-center border border-border shadow-sm active:scale-[0.98] transition-transform">
          {isTr ? 'Günlük Hedefler ve Diyet' : 'Daily Targets & Diet'}
          <ChevronRight size={18} className="text-secondary" />
        </button>
        <button onClick={() => setActiveScreen('league')} className="w-full p-5 bg-white rounded-[24px] text-left font-bold text-sm flex justify-between items-center border border-border shadow-sm active:scale-[0.98] transition-transform">
          {isTr ? 'Lig ve Sıralama' : 'League Rankings'}
          <ChevronRight size={18} className="text-secondary" />
        </button>
        <button onClick={() => setActiveScreen('feedback')} className="w-full p-5 bg-white rounded-[24px] text-left font-bold text-sm flex justify-between items-center border border-border shadow-sm active:scale-[0.98] transition-transform">
          {isTr ? 'Geri Bildirim' : 'Submit Feedback'}
          <ChevronRight size={18} className="text-secondary" />
        </button>
        <button onClick={() => setActiveScreen('reminders')} className="w-full p-5 bg-white rounded-[24px] text-left font-bold text-sm flex justify-between items-center border border-border shadow-sm active:scale-[0.98] transition-transform">
          {isTr ? 'Akıllı Nudge & Hatırlatıcılar' : 'Smart Nudges & Reminders'}
          <ChevronRight size={18} className="text-secondary" />
        </button>
        <button onClick={() => setActiveScreen('terms')} className="w-full p-5 bg-white rounded-[24px] text-left font-bold text-sm flex justify-between items-center border border-border shadow-sm active:scale-[0.98] transition-transform">
          {isTr ? 'Kullanım Koşulları ve Gizlilik' : 'Terms & Privacy'}
          <ChevronRight size={18} className="text-secondary" />
        </button>

        <button 
          onClick={onLogout}
          className="w-full p-5 bg-white text-red-500 rounded-[24px] font-bold text-sm mt-8 border border-red-100 transition-colors hover:bg-red-50 shadow-sm"
        >
          {isTr ? 'Çıkış Yap' : 'Sign Out'}
        </button>
      </div>
    </div>
  );
}
