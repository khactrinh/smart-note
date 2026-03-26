'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Note, NoteType } from '@/types/note'
import { X } from 'lucide-react'

interface Props {
  userId: string
  onClose: () => void
  onCreated: (note: Note) => void
}

const TYPES: { type: NoteType; icon: string; label: string; desc: string }[] = [
  { type: 'simple', icon: '📝', label: 'Simple / Code', desc: 'Plain text or code with syntax highlighting' },
  { type: 'markdown', icon: '⬇️', label: 'Markdown', desc: 'Write in Markdown with live preview' },
  { type: 'richtext', icon: '🎨', label: 'Rich Text', desc: 'WYSIWYG HTML editor with formatting' },
]

export default function NewNoteModal({ userId, onClose, onCreated }: Props) {
  const supabase = createClient()
  const [title, setTitle] = useState('')
  const [noteType, setNoteType] = useState<NoteType>('simple')
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState('')

  const handleCreate = async () => {
    if (!title.trim()) {
      setError('Please enter a title')
      return
    }
    setCreating(true)
    const { data, error } = await supabase
      .from('notes')
      .insert({
        user_id: userId,
        title: title.trim(),
        content: '',
        note_type: noteType,
        tags: [],
        topic: null,
        is_pinned: false,
      })
      .select()
      .single()

    setCreating(false)
    if (error || !data) {
      setError('Failed to create note. Please try again.')
    } else {
      onCreated(data as Note)
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">Create New Note</div>
          <button id="close-modal-btn" className="modal-close" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div className="form-group">
            <label className="form-label">Title</label>
            <input
              id="new-note-title"
              className="form-input"
              placeholder="Enter note title..."
              value={title}
              onChange={e => { setTitle(e.target.value); setError('') }}
              onKeyDown={e => e.key === 'Enter' && handleCreate()}
              autoFocus
            />
            {error && <p style={{ color: 'var(--danger)', fontSize: 12, marginTop: 4 }}>{error}</p>}
          </div>

          <div className="form-group">
            <label className="form-label">Note Type</label>
            <div className="type-selector">
              {TYPES.map(t => (
                <button
                  key={t.type}
                  id={`type-${t.type}`}
                  className={`type-option ${noteType === t.type ? 'selected ' + t.type : ''}`}
                  onClick={() => setNoteType(t.type)}
                >
                  <span className="type-option-icon">{t.icon}</span>
                  <span className="type-option-label">{t.label}</span>
                  <span className="type-option-desc">{t.desc}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            id="create-note-btn"
            className="btn btn-primary"
            onClick={handleCreate}
            disabled={creating}
          >
            {creating ? 'Creating...' : 'Create Note'}
          </button>
        </div>
      </div>
    </div>
  )
}
