
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  LayoutDashboard, 
  TrendingUp, 
  PlusCircle, 
  MessageSquare, 
  User,
  LogIn,
  Loader2,
  ChevronRight
} from 'lucide-react';
import { cn } from './lib/utils';
import { auth, googleProvider, getUserProfile, saveUserProfile } from './lib/firebase';
import { onAuthStateChanged, signInWithPopup, signOut, User as FirebaseUser } from 'firebase/auth';
import { Language, translations } from './lib/i18n';
import { UserProfile, ActiveTab } from './types';

// Real Views
import DashboardView from './components/dashboard/DashboardView';
import AnalyticsView from './components/analytics/AnalyticsView';
import LogMealView from './components/log/LogMealView';
import CoachView from './components/coach/CoachView';
import ProfileView from './components/profile/ProfileView';
import OnboardingView from './components/onboarding/OnboardingView';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('dash');
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [lang, setLang] = useState<Language>('tr');

  useEffect(() => {
    return onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        const p = await getUserProfile(u.uid);
        if (p) {
          if (!p.photoURL && u.photoURL) {
            p.photoURL = u.photoURL;
            saveUserProfile(p);
          }
          setProfile(p);
          setLang(p.language || 'tr');
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });
  }, []);

  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error("Login Error:", error);
    }
  };

  const handleLogout = () => signOut(auth);

  const handleOnboardingComplete = async (data: Partial<UserProfile>) => {
    if (!user) return;
    const newProfile: UserProfile = {
      uid: user.uid,
      email: user.email || '',
      displayName: user.displayName || 'User',
      photoURL: user.photoURL || '',
      ...data,
      xp: 0,
      streak: 0,
      lastLogDate: null,
      league: 'bronze',
      onboarded: true
    } as UserProfile;
    
    await saveUserProfile(newProfile);
    setProfile(newProfile);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F5F5F5] flex items-center justify-center">
        <Loader2 className="animate-spin text-black" size={40} />
      </div>
    );
  }

  const t = translations[lang];

  if (!user) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-[40px] p-10 shadow-xl shadow-accent/5 text-center border border-border">
          <div className="flex justify-center mb-8">
            <div className="flex gap-2 p-1 bg-surface rounded-full border border-border">
              {(['tr', 'en'] as const).map(l => (
                <button 
                  key={l}
                  onClick={() => setLang(l)}
                  className={`px-4 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest transition-all ${lang === l ? 'bg-primary text-white shadow-sm' : 'text-secondary hover:text-primary'}`}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>
          <div className="w-20 h-20 bg-gradient-to-tr from-accent to-secondary rounded-3xl mx-auto mb-8 flex items-center justify-center text-white shadow-xl shadow-accent/20">
            <LayoutDashboard size={36} />
          </div>
          <h1 className="text-4xl font-bold tracking-tight mb-4 text-primary">{t.welcome}</h1>
          <p className="text-secondary mb-12 font-medium">
            Gamify your nutrition and level up your health.
          </p>
          <button 
            onClick={handleLogin}
            className="w-full bg-primary text-white rounded-full py-5 font-bold flex items-center justify-center gap-3 active:scale-[0.98] transition-transform shadow-lg shadow-primary/20"
          >
            <LogIn size={20} />
            {t.googleLogin}
          </button>
        </div>
      </div>
    );
  }

  if (!profile) {
    return <OnboardingView lang={lang} onComplete={handleOnboardingComplete} />;
  }

  const tabs: { id: ActiveTab; icon: any; label: string }[] = [
    { id: 'dash', icon: LayoutDashboard, label: t.dashboard },
    { id: 'progress', icon: TrendingUp, label: t.insights },
    { id: 'log', icon: PlusCircle, label: t.log },
    { id: 'coach', icon: MessageSquare, label: t.coachTab },
    { id: 'profile', icon: User, label: t.profile },
  ];

  return (
    <div className="min-h-screen bg-surface font-sans text-primary selection:bg-accent/10 overflow-x-hidden">
      <main className="max-w-md mx-auto min-h-screen relative shadow-sm bg-white lg:rounded-[40px] lg:my-8 lg:min-h-[852px] lg:h-[852px] overflow-hidden border border-border">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, scale: 0.99 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.01 }}
            transition={{ duration: 0.2, ease: "easeInOut" }}
            className="w-full h-full overflow-y-auto"
          >
            {activeTab === 'dash' && <DashboardView profile={profile} onProfileUpdate={(updated) => setProfile(updated)} />}
            {activeTab === 'progress' && <AnalyticsView profile={profile} onProfileUpdate={(updated) => setProfile(updated)} />}
            {activeTab === 'log' && <LogMealView onLog={() => setActiveTab('dash')} profile={profile} />}
            {activeTab === 'coach' && <CoachView profile={profile} />}
            {activeTab === 'profile' && (
              <ProfileView 
                profile={profile} 
                lang={lang} 
                setLang={setLang} 
                onLogout={handleLogout} 
                onProfileUpdate={(updated) => setProfile(updated)} 
              />
            )}
          </motion.div>
        </AnimatePresence>

        <nav className="absolute bottom-0 left-0 right-0 bg-white/90 backdrop-blur-xl border-t border-border pb-safe pt-4 px-6 z-50">
          <div className="flex justify-between items-center max-w-md mx-auto relative pb-2">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "flex flex-col items-center gap-1.5 p-1 transition-all relative group w-16",
                  activeTab === tab.id ? "text-primary" : "text-secondary hover:text-primary"
                )}
              >
                <div className="relative">
                  <tab.icon size={24} strokeWidth={activeTab === tab.id ? 2.5 : 2} className={cn(
                    "transition-all",
                    activeTab === tab.id ? "text-accent" : ""
                  )} />
                  {activeTab === tab.id && (
                    <motion.div 
                      layoutId="tab-indicator"
                      className="absolute -bottom-5 left-1/2 -translate-x-1/2 w-1.5 h-1.5 bg-accent rounded-full"
                    />
                  )}
                </div>
                <span className={cn(
                  "text-[9px] font-bold tracking-widest uppercase transition-opacity",
                  activeTab === tab.id ? "opacity-100 text-accent" : "opacity-0"
                )}>
                  {tab.label}
                </span>
              </button>
            ))}
          </div>
        </nav>
      </main>
    </div>
  );
}
