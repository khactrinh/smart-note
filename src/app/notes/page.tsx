'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import type { User } from '@supabase/supabase-js'
import type { Note, SearchFilters, NoteType } from '@/types/note'
import { formatDistanceToNow } from 'date-fns'
import { Plus, Hash, X } from 'lucide-react'
import NewNoteModal from '@/components/NewNoteModal'
import DeleteConfirmModal from '@/components/DeleteConfirmModal'
import Sidebar from '@/components/notes/Sidebar'
import NoteCard, { NOTE_TYPE_CONFIG } from '@/components/notes/NoteCard'

function stripHtml(html: string) {
  return html.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim()
}

export default function NotesPage() {
  const router = useRouter()
  const supabase = createClient()

  const [user, setUser] = useState<User | null>(null)
  const [notes, setNotes] = useState<Note[]>([])
  const [loading, setLoading] = useState(true)
  const [showNewModal, setShowNewModal] = useState(false)
  const [deleteNote, setDeleteNote] = useState<Note | null>(null)
  const [filters, setFilters] = useState<SearchFilters>({
    sortBy: 'updated_at',
    sortOrder: 'desc',
  })
  const [searchInput, setSearchInput] = useState('')
  const [allTags, setAllTags] = useState<string[]>([])
  const [allTopics, setAllTopics] = useState<string[]>([])
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null)
  
  const PAGE_SIZE = 12
  const [page, setPage] = useState(1)
  const [hasNextPage, setHasNextPage] = useState(false)

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3000)
  }

  // Load user
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) {
        router.push('/')
        return
      }
      setUser(data.user)
    })
  }, [])

  const fetchNotes = useCallback(async () => {
    if (!user) return
    setLoading(true)
    try {
      const { data, error } = await supabase.rpc('search_notes', {
        p_user_id: user.id,
        p_query: filters.query || null,
        p_type: filters.note_type || null,
        p_topic: filters.topic || null,
        p_tags: filters.tags && filters.tags.length > 0 ? filters.tags : null,
        p_date_from: filters.dateFrom || null,
        p_date_to: filters.dateTo || null,
        p_sort_by: filters.sortBy || 'updated_at',
        p_sort_asc: filters.sortOrder === 'asc',
        p_limit: PAGE_SIZE,
        p_offset: (page - 1) * PAGE_SIZE,
      })

      if (error) throw error
      
      const returnedNotes = data as Note[]
      setHasNextPage(returnedNotes.length === PAGE_SIZE)
      
      const sorted = returnedNotes.sort((a, b) => {
        if (a.is_pinned && !b.is_pinned) return -1
        if (!a.is_pinned && b.is_pinned) return 1
        return 0
      })
      
      setNotes(sorted)

      // Collect unique tags and topics
      const tags = Array.from(new Set(sorted.flatMap((n: Note) => n.tags))).sort()
      const topics = Array.from(new Set(sorted.map((n: Note) => n.topic).filter(Boolean))).sort() as string[]
      setAllTags(tags)
      setAllTopics(topics)
    } catch (err) {
      console.error(err)
      showToast('Failed to load notes', 'error')
    } finally {
      setLoading(false)
    }
  }, [user, filters, page])

  useEffect(() => {
    if (user) fetchNotes()
  }, [user, fetchNotes])

  // Debounced search
  useEffect(() => {
    const t = setTimeout(() => {
      setFilters(f => ({ ...f, query: searchInput || undefined }))
      setPage(1)
    }, 350)
    return () => clearTimeout(t)
  }, [searchInput])

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/')
  }

  const handleTogglePin = async (note: Note, e: React.MouseEvent) => {
    e.stopPropagation()
    const { error } = await supabase
      .from('notes')
      .update({ is_pinned: !note.is_pinned })
      .eq('id', note.id)
    if (!error) {
      showToast(note.is_pinned ? 'Unpinned' : 'Pinned 📌')
      fetchNotes()
    }
  }

  const handleDelete = async (note: Note) => {
    const { error } = await supabase.from('notes').delete().eq('id', note.id)
    if (!error) {
      showToast('Note deleted')
      setDeleteNote(null)
      fetchNotes()
    } else {
      showToast('Failed to delete', 'error')
    }
  }

  const handleNoteCreated = (note: Note) => {
    setShowNewModal(false)
    router.push(`/notes/${note.id}`)
  }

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

  const getPreview = (note: Note) => {
    if (note.note_type === 'richtext') return stripHtml(note.content)
    if (note.note_type === 'simple' && note.content.startsWith('__SMARTNOTE_CODE:')) {
      const endIdx = note.content.indexOf('__\n')
      if (endIdx > -1) {
        return note.content.substring(endIdx + 3)
      }
    }
    return note.content
  }

  const avatarUrl = user?.user_metadata?.avatar_url
  const displayName = user?.user_metadata?.full_name || user?.email || 'User'

  const pinnedNotes = notes.filter(n => n.is_pinned)
  const regularNotes = notes.filter(n => !n.is_pinned)

  return (
    <div className="app-layout">
      <Sidebar
        user={user}
        notes={notes}
        filters={filters}
        setFilters={setFilters}
        searchInput={searchInput}
        setSearchInput={setSearchInput}
        allTags={allTags}
        allTopics={allTopics}
        setShowNewModal={setShowNewModal}
        handleLogout={handleLogout}
        setPage={setPage}
      />

      {/* Main */}
      <main className="main-content">
        <div className="notes-container">
          <div className="notes-header">
            <div>
              <h1 className="notes-title">
                {filters.note_type
                  ? NOTE_TYPE_CONFIG[filters.note_type].label + ' Notes'
                  : filters.topic
                  ? `Topic: ${filters.topic}`
                  : 'All Notes'}
              </h1>
              <p className="notes-subtitle">{notes.length} note{notes.length !== 1 ? 's' : ''}</p>
            </div>
            <button
              className="btn btn-primary"
              onClick={() => setShowNewModal(true)}
            >
              <Plus size={16} />
              New Note
            </button>
          </div>

          {/* Active filters */}
          {(filters.note_type || (filters.tags && filters.tags.length > 0) || filters.topic) && (
            <div className="filter-bar">
              {filters.note_type && (
                <button
                  className="filter-chip active"
                  onClick={() => setFilters(f => ({ ...f, note_type: undefined }))}
                >
                  {NOTE_TYPE_CONFIG[filters.note_type].icon} {NOTE_TYPE_CONFIG[filters.note_type].label}
                  <X size={12} />
                </button>
              )}
              {filters.topic && (
                <button
                  className="filter-chip active"
                  onClick={() => setFilters(f => ({ ...f, topic: undefined }))}
                >
                  <Hash size={12} /> {filters.topic}
                  <X size={12} />
                </button>
              )}
              {(filters.tags || []).map(tag => (
                <button
                  key={tag}
                  className="filter-chip active"
                  onClick={() => toggleTagFilter(tag)}
                >
                  #{tag}
                  <X size={12} />
                </button>
              ))}
              <button
                className="filter-chip"
                onClick={() => setFilters({ sortBy: 'updated_at', sortOrder: 'desc' })}
              >
                Clear all
              </button>
            </div>
          )}

          {loading ? (
            <div className="empty-state">
              <div className="spinner" />
            </div>
          ) : notes.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">📭</div>
              <div className="empty-state-title">No notes found</div>
              <div className="empty-state-desc">
                {searchInput || filters.note_type || filters.topic
                  ? 'Try adjusting your search or filters.'
                  : 'Create your first note to get started!'}
              </div>
            </div>
          ) : (
            <>
              {pinnedNotes.length > 0 && (
                <>
                  <div className="sidebar-section-label" style={{ marginBottom: '12px' }}>
                    📌 Pinned
                  </div>
                  <div className="notes-grid" style={{ marginBottom: '24px' }}>
                    {pinnedNotes.map(note => (
                      <NoteCard
                        key={note.id}
                        note={note}
                        onClick={() => router.push(`/notes/${note.id}`)}
                        onPin={(e) => handleTogglePin(note, e)}
                        onDelete={() => setDeleteNote(note)}
                        getPreview={getPreview}
                      />
                    ))}
                  </div>
                </>
              )}
              {regularNotes.length > 0 && (
                <>
                  {pinnedNotes.length > 0 && (
                    <div className="sidebar-section-label" style={{ marginBottom: '12px' }}>
                      All Notes
                    </div>
                  )}
                  <div className="notes-grid">
                    {regularNotes.map(note => (
                      <NoteCard
                        key={note.id}
                        note={note}
                        onClick={() => router.push(`/notes/${note.id}`)}
                        onPin={(e) => handleTogglePin(note, e)}
                        onDelete={() => setDeleteNote(note)}
                        getPreview={getPreview}
                      />
                    ))}
                  </div>
                </>
              )}
              
              {/* Pagination Controls */}
              <div className="pagination-bar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '32px', padding: '16px 0', borderTop: '1px solid var(--border)' }}>
                <button 
                  className="btn btn-secondary" 
                  disabled={page === 1} 
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                >
                  Previous
                </button>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', color: 'var(--text-muted)' }}>
                  Page 
                  <input 
                    type="number" 
                    min={1} 
                    value={page || ''}
                    onChange={(e) => {
                      const val = parseInt(e.target.value)
                      if (!isNaN(val)) setPage(Math.max(1, val))
                    }}
                    style={{ 
                      width: '60px', 
                      padding: '4px 8px', 
                      borderRadius: '6px', 
                      border: '1px solid var(--border)', 
                      background: 'var(--bg-elevated)', 
                      color: 'var(--text-primary)', 
                      textAlign: 'center' 
                    }}
                  />
                </div>
                <button 
                  className="btn btn-secondary" 
                  disabled={!hasNextPage} 
                  onClick={() => setPage(p => p + 1)}
                >
                  Next
                </button>
              </div>
            </>
          )}
        </div>
      </main>

      {/* Modals */}
      {showNewModal && user && (
        <NewNoteModal
          userId={user.id}
          onClose={() => setShowNewModal(false)}
          onCreated={handleNoteCreated}
        />
      )}
      {deleteNote && (
        <DeleteConfirmModal
          note={deleteNote}
          onConfirm={() => handleDelete(deleteNote)}
          onClose={() => setDeleteNote(null)}
        />
      )}

      {/* Toast */}
      {toast && (
        <div className={`toast ${toast.type}`}>
          {toast.type === 'success' ? '✓' : '✕'} {toast.msg}
        </div>
      )}
    </div>
  )
}

