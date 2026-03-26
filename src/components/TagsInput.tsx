'use client'

import { useState, KeyboardEvent } from 'react'
import { X } from 'lucide-react'

interface Props {
  value: string[]
  onChange: (tags: string[]) => void
}

export default function TagsInput({ value, onChange }: Props) {
  const [input, setInput] = useState('')

  const addTag = (tag: string) => {
    const cleaned = tag.trim().toLowerCase().replace(/[^a-z0-9-_]/g, '')
    if (cleaned && !value.includes(cleaned)) {
      onChange([...value, cleaned])
    }
    setInput('')
  }

  const removeTag = (tag: string) => {
    onChange(value.filter(t => t !== tag))
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      addTag(input)
    } else if (e.key === 'Backspace' && !input && value.length > 0) {
      removeTag(value[value.length - 1])
    }
  }

  return (
    <div
      className="tags-input-container"
      onClick={() => document.getElementById('tags-text-input')?.focus()}
    >
      {value.map(tag => (
        <span key={tag} className="tag-pill">
          #{tag}
          <button
            className="tag-pill-remove"
            onClick={(e) => { e.stopPropagation(); removeTag(tag) }}
          >
            ×
          </button>
        </span>
      ))}
      <input
        id="tags-text-input"
        className="tags-text-input"
        value={input}
        onChange={e => setInput(e.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={() => { if (input.trim()) addTag(input) }}
        placeholder={value.length === 0 ? 'Add tags... (Enter or comma)' : ''}
      />
    </div>
  )
}
