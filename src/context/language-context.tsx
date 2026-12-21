"use client"

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import {
  EN_MESSAGES, isLanguage, isRtl, LANG_COOKIE, loadMessages, makeTranslator, pickLanguage,
  type Language, type Messages, type TranslateFn,
} from '@/lib/i18n'

interface LanguageContextType {
  language: Language
  setLanguage: (lang: Language) => void
  t: TranslateFn
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined)

const STORAGE_KEY = 'lang'

function applyDocumentLanguage(lang: Language) {
  document.documentElement.lang = lang
  document.documentElement.dir = isRtl(lang) ? 'rtl' : 'ltr'
  // A year; read by the server so server-rendered pages use the same language.
  document.cookie = `${LANG_COOKIE}=${lang}; path=/; max-age=31536000; samesite=lax`
}

export function LanguageProvider({ initialLanguage = 'en', initialMessages = EN_MESSAGES, children }: {
  initialLanguage?: Language
  initialMessages?: Messages
  children: React.ReactNode
}) {
  // The server already rendered in initialLanguage (from the cookie or the browser's Accept-Language), so the first paint is in the right language.
  const [language, setLanguageState] = useState<Language>(initialLanguage)
  const [messages, setMessages] = useState<Messages>(initialMessages)

  const activate = useCallback(async (lang: Language) => {
    setLanguageState(lang)
    applyDocumentLanguage(lang)
    try {
      setMessages(await loadMessages(lang))
    } catch {
      setMessages(EN_MESSAGES)
    }
  }, [])

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY)
    const lang = isLanguage(saved) ? saved : (pickLanguage(navigator.languages ?? [navigator.language]) ?? initialLanguage)
    if (lang === initialLanguage) applyDocumentLanguage(lang)
    else void activate(lang)
  }, [activate, initialLanguage])

  const setLanguage = useCallback((lang: Language) => {
    localStorage.setItem(STORAGE_KEY, lang)
    void activate(lang)
  }, [activate])

  const t = useMemo(() => makeTranslator(messages), [messages])

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  )
}

export function useTranslation() {
  const context = useContext(LanguageContext)
  if (context === undefined) {
    throw new Error('useTranslation must be used within a LanguageProvider')
  }
  return context
}

export const useLanguage = useTranslation
