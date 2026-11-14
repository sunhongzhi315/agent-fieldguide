'use client';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { LearningStore } from '../../lib/learning-store.mjs';
const Context=createContext<any>(null);
export function LearningProvider({children}:{children:ReactNode}){
  const [store]=useState(()=>new LearningStore());
  const [state,setState]=useState(store.snapshot);
  useEffect(()=>{
    const stop=store.subscribe(setState);store.sync();
    const refresh=()=>{if(document.visibilityState==='visible')store.sync();};
    const interval=setInterval(refresh,45000);
    window.addEventListener('focus',refresh);window.addEventListener('online',refresh);
    return()=>{stop();clearInterval(interval);window.removeEventListener('focus',refresh);window.removeEventListener('online',refresh);store.destroy();};
  },[store]);
  return <Context.Provider value={{store,state}}>{children}</Context.Provider>;
}
export function useLearning(){return useContext(Context);}
export const emptyLesson=()=>({read:false,checks:[false,false,false],answer:-1,mastered:false,evidence:''});
export const syncLabels:Record<string,string>={loading:'正在连接',syncing:'同步中',synced:'已同步',pending:'待同步',offline:'离线 · 已保留本机',signin:'登录后同步',local:'保存在本机',conflict:'有版本冲突'};
