import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { MagnifyingGlass } from '@phosphor-icons/react'
import { useI18n } from '../i18n'

export function RailSearch() {
  const { t } = useI18n()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')

  return (
    <form
      className="bfeed-search"
      role="search"
      onSubmit={(event) => {
        event.preventDefault()
        const value = query.trim()
        if (value) navigate(`/search?q=${encodeURIComponent(value)}`)
      }}
    >
      <MagnifyingGlass size={14} />
      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={t('feed.searchPlaceholder')}
        aria-label={t('feed.searchPlaceholder')}
      />
    </form>
  )
}
