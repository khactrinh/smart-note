'use client'

import { useEffect, useState, useCallback, useRef, use } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import type { Note, NoteType } from '@/types/note'
import { ArrowLeft, Save, Pin, Clock, Tag, Hash, Loader2, Check } from 'lucide-react'
import SimpleEditor from '@/components/editors/SimpleEditor'
import MarkdownEditor from '@/components/editors/MarkdownEditor'
import RichTextEditor from '@/components/editors/RichTextEditor'
import TagsInput from '@/components/TagsInput'
import { formatDistanceToNow } from 'date-fns'

const NOTE_TYPE_CONFIG: Record<NoteType, { label: string; icon: string }> = {
  simple: { label: 'Simple / Code', icon: '📝' },
  markdown: { label: 'Markdown', icon: '⬇️' },
  richtext: { label: 'Rich Text', icon: '🎨' },
}

export default function NoteEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const supabase = createClient()

  const [note, setNote] = useState<Note | null>(null)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [tags, setTags] = useState<string[]>([])
  const [topic, setTopic] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const fetchNote = useCallback(async () => {
    const { data, error } = await supabase
      .from('notes')
      .select('*')
      .eq('id', id)
      .single()

    if (error || !data) {
      setError('Note not found')
    } else {
      setNote(data as Note)
      setTitle(data.title)
      setContent(data.content)
      setTags(data.tags || [])
      setTopic(data.topic || '')
    }
    setLoading(false)
  }, [id])

  useEffect(() => {
    fetchNote()
  }, [fetchNote])

  const saveNote = useCallback(async (
    titleVal: string,
    contentVal: string,
    tagsVal: string[],
    topicVal: string,
  ) => {
    if (!note) return
    setSaving(true)
    const { error } = await supabase
      .from('notes')
      .update({
        title: titleVal,
        content: contentVal,
        tags: tagsVal,
        topic: topicVal || null,
      })
      .eq('id', note.id)

    setSaving(false)
    if (!error) {
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    }
  }, [note])

  // Auto-save after 1s of inactivity
  const scheduleAutoSave = useCallback((
    titleVal: string,
    contentVal: string,
    tagsVal: string[],
    topicVal: string,
  ) => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
    saveTimerRef.current = setTimeout(() => {
      saveNote(titleVal, contentVal, tagsVal, topicVal)
    }, 1200)
  }, [saveNote])

  const handleTitleChange = (val: string) => {
    setTitle(val)
    scheduleAutoSave(val, content, tags, topic)
  }

  const handleContentChange = (val: string) => {
    setContent(val)
    scheduleAutoSave(title, val, tags, topic)
  }

  const handleTagsChange = (val: string[]) => {
    setTags(val)
    scheduleAutoSave(title, content, val, topic)
  }

  const handleTopicChange = (val: string) => {
    setTopic(val)
    scheduleAutoSave(title, content, tags, val)
  }

  const handleManualSave = () => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
    saveNote(title, content, tags, topic)
  }

  const handleTogglePin = async () => {
    if (!note) return
    const { error, data } = await supabase
      .from('notes')
      .update({ is_pinned: !note.is_pinned })
      .eq('id', note.id)
      .select()
      .single()
    if (!error && data) {
      setNote(data as Note)
    }
  }

  if (loading) {
    return (
      <div className="editor-page" style={{ alignItems: 'center', justifyContent: 'center' }}>
        <div className="spinner" style={{ width: 32, height: 32 }} />
      </div>
    )
  }

  if (error || !note) {
    return (
      <div className="editor-page" style={{ alignItems: 'center', justifyContent: 'center' }}>
        <div className="empty-state">
          <div className="empty-state-icon">😶</div>
          <div className="empty-state-title">Note not found</div>
          <Link href="/notes" className="btn btn-primary" style={{ marginTop: 16 }}>
            Back to Notes
          </Link>
        </div>
      </div>
    )
  }

  const cfg = NOTE_TYPE_CONFIG[note.note_type]

  return (
    <div className="editor-page">
      {/* Top Toolbar */}
      <div className="editor-toolbar">
        <div className="toolbar-left">
          <Link href="/notes" className="card-icon-btn" title="Back to notes">
            <ArrowLeft size={18} />
          </Link>
          <span className={`note-type-badge ${note.note_type}`} style={{ marginRight: 4 }}>
            {cfg.icon} {cfg.label}
          </span>
          <input
            id="note-title-input"
            className="editor-title-input"
            value={title}
            onChange={e => handleTitleChange(e.target.value)}
            placeholder="Untitled Note"
          />
        </div>
        <div className="toolbar-right">
          {saving && <Loader2 size={16} style={{ color: 'var(--text-muted)', animation: 'spin 0.6s linear infinite' }} />}
          {saved && !saving && <Check size={16} style={{ color: 'var(--success)' }} />}
          <button
            id="pin-btn"
            className="card-icon-btn"
            onClick={handleTogglePin}
            title={note.is_pinned ? 'Unpin' : 'Pin'}
            style={{ color: note.is_pinned ? 'var(--warning)' : undefined }}
          >
            <Pin size={16} />
          </button>
          <button
            id="save-btn"
            className="btn btn-primary"
            onClick={handleManualSave}
            disabled={saving}
            style={{ padding: '6px 14px', fontSize: 13 }}
          >
            <Save size={14} />
            Save
          </button>
        </div>
      </div>

      {/* Meta Bar */}
      <div className="editor-meta">
        <div className="meta-item">
          <Hash size={13} />
          <input
            className="meta-input"
            placeholder="Topic..."
            value={topic}
            onChange={e => handleTopicChange(e.target.value)}
            style={{ width: 160 }}
          />
        </div>
        <div className="meta-item" style={{ flex: 1 }}>
          <Tag size={13} />
          <TagsInput value={tags} onChange={handleTagsChange} />
        </div>
        <div className="meta-item">
          <Clock size={13} />
          <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>
            Updated {formatDistanceToNow(new Date(note.updated_at), { addSuffix: true })}
          </span>
        </div>
      </div>

      {/* Editor Body */}
      <div className="editor-body">
        {note.note_type === 'simple' && (
          <SimpleEditor value={content} onChange={handleContentChange} />
        )}
        {note.note_type === 'markdown' && (
          <MarkdownEditor value={content} onChange={handleContentChange} />
        )}
        {note.note_type === 'richtext' && (
          <RichTextEditor value={content} onChange={handleContentChange} />
        )}
      </div>
    </div>
  )
}
