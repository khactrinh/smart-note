import { formatDistanceToNow } from 'date-fns'
import { Pin, Trash2, Hash } from 'lucide-react'
import type { Note, NoteType } from '@/types/note'

export const NOTE_TYPE_CONFIG: Record<NoteType, { label: string; icon: string; color: string }> = {
  simple: { label: 'Simple', icon: '📝', color: 'var(--note-simple)' },
  markdown: { label: 'Markdown', icon: '⬇️', color: 'var(--note-markdown)' },
  richtext: { label: 'Rich Text', icon: '🎨', color: 'var(--note-richtext)' },
}

export default function NoteCard({
  note,
  onClick,
  onPin,
  onDelete,
  getPreview,
}: {
  note: Note
  onClick: () => void
  onPin: (e: React.MouseEvent) => void
  onDelete: () => void
  getPreview: (note: Note) => string
}) {
  const cfg = NOTE_TYPE_CONFIG[note.note_type]

  return (
    <div
      id={`note-card-${note.id}`}
      className={`note-card ${note.is_pinned ? 'pinned' : ''}`}
      style={{ '--note-type-color': cfg.color } as React.CSSProperties}
      onClick={onClick}
    >
      <div className="note-card-header">
        <span className={`note-type-badge ${note.note_type}`}>
          {cfg.icon} {cfg.label}
        </span>
        <div className="note-card-actions">
          <button
            className="card-icon-btn"
            onClick={onPin}
            title={note.is_pinned ? 'Unpin' : 'Pin'}
          >
            <Pin size={14} style={{ opacity: note.is_pinned ? 1 : 0.6 }} />
          </button>
          <button
            className="card-icon-btn danger"
            onClick={(e) => { e.stopPropagation(); onDelete() }}
            title="Delete"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      <div className="note-card-title">{note.title || 'Untitled'}</div>

      {note.topic && (
        <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '6px' }}>
          <Hash size={10} style={{ display: 'inline', marginRight: 2 }} />{note.topic}
        </div>
      )}

      <div className="note-card-preview">{getPreview(note) || 'No content'}</div>

      <div className="note-card-footer">
        <div className="note-tags">
          {note.tags.slice(0, 3).map(tag => (
            <span key={tag} className="note-tag">#{tag}</span>
          ))}
          {note.tags.length > 3 && (
            <span className="note-tag">+{note.tags.length - 3}</span>
          )}
        </div>
        <span className="note-date">
          {formatDistanceToNow(new Date(note.updated_at), { addSuffix: true })}
        </span>
      </div>
    </div>
  )
}
