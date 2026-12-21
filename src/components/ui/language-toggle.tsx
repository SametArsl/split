"use client"

import * as React from "react"
import { useLanguage } from "@/context/language-context"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Languages, Check } from "lucide-react"
import { LANGUAGES } from "@/lib/i18n"

export function LanguageToggle() {
  const { language, setLanguage } = useLanguage()
  const [mounted, setMounted] = React.useState(false)

  // Avoid hydration mismatch
  React.useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) {
    return (
      <Button variant="outline" size="sm" className="h-8 w-12 sm:h-9 sm:w-14">
        {language.toUpperCase()}
      </Button>
    )
  }


  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="h-8 w-12 sm:h-9 sm:w-14 shadow-sm font-bold gap-1 sm:gap-2 px-1 sm:px-2 rounded-xl transition-all hover:bg-muted"
        >
          <Languages className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground" />
          <span className="text-[10px] sm:text-xs">{language.toUpperCase()}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52 max-h-80 overflow-y-auto rounded-2xl shadow-xl border-border">
        {LANGUAGES.map((lang) => (
          <DropdownMenuItem
            key={lang.code}
            onClick={() => setLanguage(lang.code)}
            lang={lang.code}
            dir={lang.rtl ? "rtl" : "ltr"}
            className="flex items-center justify-between cursor-pointer rounded-xl focus:bg-accent focus:text-link m-1"
          >
            <span className="font-medium">{lang.nativeName}</span>
            {language === lang.code && (
              <Check className="h-4 w-4 text-link" />
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
