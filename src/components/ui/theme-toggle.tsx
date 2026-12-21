"use client"

import * as React from "react"
import { Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"
import { Button } from "@/components/ui/button"
import { useTranslation } from "@/context/language-context"

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  const { t } = useTranslation()
  const [mounted, setMounted] = React.useState(false)

  // Avoid hydration mismatch
  React.useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) {
    return (
      <Button variant="outline" size="icon" className="h-8 w-8 sm:h-9 sm:w-9">
        <Sun className="h-[1.2rem] w-[1.2rem] scale-100 transition-all" />
      </Button>
    )
  }

  return (
    <Button
      variant="outline"
      size="icon"
      className="h-8 w-8 sm:h-9 sm:w-9 shadow-sm"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      title={t("web.theme_toggle")}
    >
      <Sun className="h-[1.2rem] w-[1.2rem] rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
      <Moon className="absolute h-[1.2rem] w-[1.2rem] rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
      <span className="sr-only">{t("web.theme_toggle")}</span>
    </Button>
  )
}
