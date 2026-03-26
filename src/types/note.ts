export type NoteType = 'simple' | 'markdown' | 'richtext'

export interface Note {
  id: string
  user_id: string
  title: string
  content: string
  note_type: NoteType
  tags: string[]
  topic: string | null
  created_at: string
  updated_at: string
  is_pinned: boolean
  color: string | null
}

export interface NoteInsert {
  title: string
  content: string
  note_type: NoteType
  tags: string[]
  topic?: string | null
  is_pinned?: boolean
  color?: string | null
}

export interface NoteUpdate {
  title?: string
  content?: string
  note_type?: NoteType
  tags?: string[]
  topic?: string | null
  is_pinned?: boolean
  color?: string | null
  updated_at?: string
}

export interface SearchFilters {
  query?: string
  note_type?: NoteType
  tags?: string[]
  topic?: string
  dateFrom?: string
  dateTo?: string
  sortBy?: 'updated_at' | 'created_at' | 'title'
  sortOrder?: 'asc' | 'desc'
}
