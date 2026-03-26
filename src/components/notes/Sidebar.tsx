'use client'

import { useEffect, useState, type Dispatch, type SetStateAction } from 'react'
import { Plus, Search, Hash, LogOut, Sun, Moon } from 'lucide-react'
import { useTheme } from 'next-themes'
import type { User } from '@supabase/supabase-js'
import type { Note, SearchFilters, NoteType } from '@/types/note'
import { NOTE_TYPE_CONFIG } from './NoteCard'

interface SidebarProps {
  user: User | null
  notes: Note[]
  filters: SearchFilters
  setFilters: Dispatch<SetStateAction<SearchFilters>>
  searchInput: string
  setSearchInput: (val: string) => void
  allTags: string[]
  allTopics: string[]
  setShowNewModal: (show: boolean) => void
  handleLogout: () => void
  setPage: (page: number) => void
}

export default function Sidebar({
  user,
  notes,
  filters,
  setFilters,
  searchInput,
  setSearchInput,
  allTags,
  allTopics,
  setShowNewModal,
  handleLogout,
  setPage,
}: SidebarProps) {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  
  useEffect(() => {
    setMounted(true)
  }, [])

  const toggleTypeFilter = (type: NoteType) => {
    setFilters(f => ({
      ...f,
      note_type: f.note_type === type ? undefined : type,
    }))
    setPage(1)
  }

  const toggleTagFilter = (tag: string) => {
    setFilters(f => {
      const current = f.tags || []
      const next = current.includes(tag) ? current.filter(t => t !== tag) : [...current, tag]
      return { ...f, tags: next.length > 0 ? next : undefined }
    })
    setPage(1)
  }

  const avatarUrl = user?.user_metadata?.avatar_url
  const displayName = user?.user_metadata?.full_name || user?.email || 'User'

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">✦</div>
          Smart Note
        </div>
        <button
          id="new-note-btn"
          className="sidebar-new-btn"
          onClick={() => setShowNewModal(true)}
        >
          <Plus size={16} />
          New Note
        </button>
      </div>

      <div className="sidebar-search">
        <div className="search-input-wrapper">
          <Search size={14} />
          <input
            id="search-input"
            className="search-input"
            placeholder="Search notes..."
            value={searchInput}
            onChange={e => setSearchInput(e.target.value)}
          />
        </div>
      </div>

      <nav className="sidebar-nav">
        <div className="sidebar-section-label">Note Types</div>
        {(Object.entries(NOTE_TYPE_CONFIG) as [NoteType, typeof NOTE_TYPE_CONFIG[NoteType]][]).map(([type, cfg]) => (
          <button
            key={type}
            id={`filter-type-${type}`}
            className={`sidebar-nav-item ${filters.note_type === type ? 'active' : ''}`}
            onClick={() => toggleTypeFilter(type)}
          >
            <span>{cfg.icon}</span>
            {cfg.label}
            <span className="item-count">{notes.filter(n => n.note_type === type).length}</span>
          </button>
        ))}

        {allTopics.length > 0 && (
          <>
            <div className="sidebar-section-label" style={{ marginTop: '12px' }}>Topics</div>
            {allTopics.map(topic => (
              <button
                key={topic}
                className={`sidebar-nav-item ${filters.topic === topic ? 'active' : ''}`}
                onClick={() => {
                  setFilters(f => ({ ...f, topic: f.topic === topic ? undefined : topic }))
                  setPage(1)
                }}
              >
                <Hash size={14} />
                {topic}
              </button>
            ))}
          </>
        )}

        {allTags.length > 0 && (
          <>
            <div className="sidebar-section-label" style={{ marginTop: '12px' }}>Tags</div>
            {allTags.map(tag => (
              <button
                key={tag}
                className={`sidebar-nav-item ${(filters.tags || []).includes(tag) ? 'active' : ''}`}
                onClick={() => toggleTagFilter(tag)}
              >
                <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>#</span>
                {tag}
              </button>
            ))}
          </>
        )}
      </nav>

      <div className="sidebar-footer">
        <div className="user-info">
          {avatarUrl ? (
            <img src={avatarUrl} alt="avatar" className="user-avatar" />
          ) : (
            <div className="user-avatar-placeholder">
              {displayName?.[0]?.toUpperCase()}
            </div>
          )}
          <div className="user-details">
            <div className="user-name">{displayName}</div>
            <div className="user-email">{user?.email}</div>
          </div>
          {mounted && (
            <button 
              className="logout-btn" 
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} 
              title="Toggle Theme"
              style={{ marginRight: 4 }}
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>
          )}
          <button id="logout-btn" className="logout-btn" onClick={handleLogout} title="Sign out">
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </aside>
  )
}
