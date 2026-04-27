
import React, { useState, useEffect } from 'react';
import { Send, Bot, Loader2 } from 'lucide-react';
import { motion } from 'motion/react';
import Markdown from 'react-markdown';
import { cn } from '../../lib/utils';
import { getAIAdvice } from '../../services/geminiService';
import { getTodaysLogs } from '../../lib/firebase';
import { UserProfile, FoodLog } from '../../types';
import { translations } from '../../lib/i18n';

interface Props {
  profile: UserProfile;
}

export default function CoachView({ profile }: Props) {
  const t = translations[profile.language || 'tr'].coach;
  const [messages, setMessages] = useState<{ id: string; sender: 'user' | 'bot'; text: string }[]>([
    { id: '1', sender: 'bot', text: profile.language === 'tr' ? `Merhaba ${profile.displayName.split(' ')[0]}! Bugün hedeflerin için sana nasıl yardımcı olabilirim?` : `Hello ${profile.displayName.split(' ')[0]}! How can I help you reach your goals today?` }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [logs, setLogs] = useState<FoodLog[]>([]);

  useEffect(() => {
    getTodaysLogs(profile.uid).then(setLogs);
  }, [profile.uid]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = { id: Date.now().toString(), sender: 'user' as const, text: input };
    const botMessageId = (Date.now() + 1).toString();
    
    setMessages(prev => [...prev, userMessage, { id: botMessageId, sender: 'bot', text: '' }]);
    setInput('');
    setIsLoading(true);

    try {
      await getAIAdvice([...messages, userMessage], profile, logs, (chunkText) => {
        setMessages(prev => prev.map(m => 
          m.id === botMessageId ? { ...m, text: chunkText } : m
        ));
      });
    } catch (error) {
       console.error(error);
       setMessages(prev => prev.map(m => 
        m.id === botMessageId ? { ...m, text: "Error connection to Aura. Please try again." } : m
      ));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-white">
      <div className="p-8 pb-4 flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-primary">{t.aura}</h2>
          <p className="text-accent text-[10px] font-bold uppercase tracking-widest mt-1 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse"></span>
            {t.online}
          </p>
        </div>
        <div className="w-12 h-12 rounded-[20px] bg-accent/10 flex items-center justify-center text-accent">
           <Bot size={24} />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-6">
        {messages.map((m) => {
          if (m.sender === 'bot' && !m.text) {
             return (
               <div key={m.id} className="flex justify-start">
                 <div className="bg-surface p-5 rounded-[24px] rounded-tl-none border border-border shadow-sm flex items-center gap-3">
                   <div className="flex gap-1.5">
                     <span className="w-2 h-2 rounded-full bg-accent animate-bounce" style={{ animationDelay: '0ms' }} />
                     <span className="w-2 h-2 rounded-full bg-accent animate-bounce" style={{ animationDelay: '150ms' }} />
                     <span className="w-2 h-2 rounded-full bg-accent animate-bounce" style={{ animationDelay: '300ms' }} />
                   </div>
                 </div>
               </div>
             );
          }
          return (
            <motion.div
              key={m.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={cn(
                "flex w-full",
                m.sender === 'user' ? "justify-end" : "justify-start"
              )}
            >
              <div className={cn(
                "max-w-[85%] p-5 rounded-[24px] text-sm leading-relaxed font-bold",
                m.sender === 'user' 
                  ? "bg-accent text-white rounded-tr-none shadow-md shadow-accent/20" 
                  : "bg-surface text-primary rounded-tl-none border border-border shadow-sm markdown-body"
              )}>
                {m.sender === 'bot' ? <Markdown>{m.text}</Markdown> : m.text}
              </div>
            </motion.div>
          );
        })}
      </div>

      <div className="p-6 pt-4 pb-32">
        <div className="flex items-center gap-3 bg-surface rounded-[24px] p-2 border border-border focus-within:ring-2 focus-within:ring-accent/20 transition-all shadow-sm">
          <input 
            type="text" 
            placeholder={t.placeholder}
            className="flex-1 bg-transparent py-3 px-4 text-sm font-bold text-primary outline-none placeholder:text-secondary"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          />
          <button 
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            className="w-12 h-12 bg-primary text-white rounded-2xl flex items-center justify-center active:scale-95 disabled:opacity-50 transition-transform shadow-md"
          >
            <Send size={18} className="translate-x-[2px]" />
          </button>
        </div>
      </div>
    </div>
  );
}
