import { useState, useMemo } from 'react'
import { Search, ArrowLeftRight } from 'lucide-react'
import { useLanguages } from '@/hooks/useLanguages'
import type { Language } from '@/types/translation'

export interface LanguagePanelProps {
  languages: Language[]
  selectedLanguage: Language
  setSelectedLanguage: (code: string) => void
  direction: 'source' | 'target'
  canSwap?: boolean
  onSwap?: () => void
  placeholder?: string
}

export default function LanguagePanel({
  languages,
  selectedLanguage,
  setSelectedLanguage,
  direction,
  canSwap = false,
  onSwap,
}: LanguagePanelProps) {
  const { searchLanguages, isLoadingLanguages } = useLanguages()
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  // Filter out the currently selected language from suggestions
  const availableForSelection = useMemo(() => {
    return languages.filter((l) => l.code !== selectedLanguage.code)
  }, [languages, selectedLanguage.code])

  const filteredLanguages = useMemo(() => {
    if (!searchQuery.trim()) return availableForSelection
    return searchLanguages(searchQuery).filter(
      (l) => l.code !== selectedLanguage.code
    )
  }, [searchQuery, availableForSelection, selectedLanguage.code, searchLanguages])

  const showSwap = direction === 'source' && canSwap && Boolean(onSwap)

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="block text-sm font-medium text-foreground">
          {direction === 'source' ? 'Source Language' : 'Target Language'}
        </label>
        {direction === 'source' && (
          <button
            type="button"
            onClick={() => setSelectedLanguage('auto')}
            className={`text-xs px-2 py-0.5 rounded transition-colors ${
              selectedLanguage.code === 'auto'
                ? 'bg-primary text-primary-foreground font-semibold'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Auto Detect
          </button>
        )}
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
        <select
          value={selectedLanguage.code}
          onChange={(e) => {
            const code = e.target.value
            if (code && code !== selectedLanguage.code) {
              setSelectedLanguage(code)
            }
          }}
          disabled={isLoadingLanguages}
          className="w-full rounded-md border border-input bg-card px-3 py-2 pl-9 pr-10 text-sm focus:ring-2 focus:ring-primary focus:border-primary appearance-none cursor-pointer"
        >
          {direction === 'source' && (
            <option value="auto">Auto Detect</option>
          )}
          {languages.map((lang) => (
            <option key={lang.code} value={lang.code}>
              {lang.name} ({lang.code})
            </option>
          ))}
        </select>

        {showSwap && onSwap && (
          <button
            type="button"
            onClick={onSwap}
            className="absolute right-2 top-1/2 -translate-y-1/2 hover:bg-muted p-1.5 rounded-md transition-colors"
            title="Swap languages"
            aria-label="Swap languages"
          >
            <ArrowLeftRight className="h-4 w-4 text-muted-foreground hover:text-foreground" />
          </button>
        )}
      </div>

      {searchOpen && (
        <div className="absolute right-0 w-64 max-h-80 overflow-y-auto rounded-md border bg-card shadow-lg mt-2 z-10 p-4">
          <input
            type="text"
            placeholder="Search languages..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-md border px-3 py-2 text-sm focus:ring-2 focus:ring-primary mb-2"
            disabled={isLoadingLanguages}
          />
          <div className="space-y-1 max-h-40 overflow-y-auto">
            {filteredLanguages.map((lang) => (
              <button
                key={lang.code}
                onClick={() => {
                  setSelectedLanguage(lang.code)
                  setSearchOpen(false)
                }}
                className="w-full flex items-center justify-between py-1.5 px-2 rounded-md hover:bg-accent/20 text-left text-xs"
              >
                <span>{lang.name}</span>
                <span className="text-muted-foreground">{lang.code}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
