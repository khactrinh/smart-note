'use client'

import { useEffect, useRef, useState } from 'react'
import { EditorView, basicSetup } from 'codemirror'
import { EditorState } from '@codemirror/state'
import { oneDark } from '@codemirror/theme-one-dark'
import { javascript } from '@codemirror/lang-javascript'
import { python } from '@codemirror/lang-python'
import { css } from '@codemirror/lang-css'
import { html } from '@codemirror/lang-html'
import { markdown } from '@codemirror/lang-markdown'
import { sql } from '@codemirror/lang-sql'
import { StreamLanguage } from '@codemirror/language'
import { csharp } from '@codemirror/legacy-modes/mode/clike'
import { yaml } from '@codemirror/legacy-modes/mode/yaml'
import { json } from '@codemirror/lang-json'

const LANGUAGES = [
  { label: 'Plain Text', value: 'text' },
  { label: 'JSON', value: 'json' },
  { label: 'YAML', value: 'yaml' },
  { label: 'C#', value: 'csharp' },
  { label: 'React (TSX)', value: 'react' },
  { label: 'Angular (TS)', value: 'angular-ts' },
  { label: 'Angular (HTML)', value: 'angular-html' },
  { label: 'JavaScript', value: 'javascript' },
  { label: 'TypeScript', value: 'typescript' },
  { label: 'Python', value: 'python' },
  { label: 'CSS', value: 'css' },
  { label: 'HTML', value: 'html' },
  { label: 'Markdown', value: 'markdown' },
  { label: 'SQL', value: 'sql' },
]

function getLanguageExtension(lang: string) {
  switch (lang) {
    case 'javascript': return javascript()
    case 'typescript': return javascript({ typescript: true })
    case 'react': return javascript({ jsx: true, typescript: true })
    case 'angular-ts': return javascript({ typescript: true })
    case 'angular-html': return html()
    case 'csharp': return StreamLanguage.define(csharp)
    case 'json': return json()
    case 'yaml': return StreamLanguage.define(yaml)
    case 'python': return python()
    case 'css': return css()
    case 'html': return html()
    case 'markdown': return markdown()
    case 'sql': return sql()
    default: return []
  }
}

const CODE_PREFIX = '__SMARTNOTE_CODE:'

function parseValue(val: string) {
  if (val.startsWith(CODE_PREFIX)) {
    const endIdx = val.indexOf('__\n')
    if (endIdx > -1) {
      const lang = val.substring(CODE_PREFIX.length, endIdx)
      const content = val.substring(endIdx + 3)
      return { isCode: true, lang, content }
    }
  }
  return { isCode: false, lang: 'text', content: val }
}

function encodeValue(isCode: boolean, lang: string, content: string) {
  if (isCode) {
    return `${CODE_PREFIX}${lang}__\n${content}`
  }
  return content
}

interface Props {
  value: string
  onChange: (val: string) => void
}

export default function SimpleEditor({ value, onChange }: Props) {
  const { isCode, lang, content } = parseValue(value)
  const editorRef = useRef<HTMLDivElement>(null)
  const viewRef = useRef<EditorView | null>(null)

  useEffect(() => {
    if (!editorRef.current || !isCode) return

    const langExt = getLanguageExtension(lang)

    const state = EditorState.create({
      doc: content,
      extensions: [
        basicSetup,
        oneDark,
        ...(Array.isArray(langExt) ? langExt : [langExt]),
        EditorView.updateListener.of(update => {
          if (update.docChanged) {
            onChange(encodeValue(true, lang, update.state.doc.toString()))
          }
        }),
        EditorView.theme({
          '&': {
            height: '100%',
            fontSize: '14px',
          },
          '.cm-scroller': {
            overflow: 'auto',
            fontFamily: 'var(--font-geist-mono), "Fira Code", monospace',
          },
          '.cm-content': {
            padding: '16px 20px',
          },
        }),
      ],
    })

    const view = new EditorView({
      state,
      parent: editorRef.current,
    })

    viewRef.current = view

    return () => {
      view.destroy()
      viewRef.current = null
    }
  }, [lang, isCode]) // Recreate on language change

  // Sync external value changes (only when editor is not focused)
  useEffect(() => {
    const view = viewRef.current
    if (!view) return
    const currentDoc = view.state.doc.toString()
    if (currentDoc !== content) {
      view.dispatch({
        changes: { from: 0, to: view.state.doc.length, insert: content },
      })
    }
  }, [content])

  if (!isCode) {
    // Plain text textarea mode
    return (
      <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
        <div style={{
          padding: '8px 20px',
          borderBottom: '1px solid var(--border)',
          background: 'var(--bg-surface)',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
        }}>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Mode:</span>
          <button
            className={`filter-chip ${!isCode ? 'active' : ''}`}
            onClick={() => onChange(encodeValue(false, lang, content))}
            style={{ borderRadius: 6, padding: '3px 10px', fontSize: 12 }}
          >
            📄 Plain Text
          </button>
          <button
            className={`filter-chip ${isCode ? 'active' : ''}`}
            onClick={() => onChange(encodeValue(true, lang, content))}
            style={{ borderRadius: 6, padding: '3px 10px', fontSize: 12 }}
          >
            💻 Code
          </button>
        </div>
        <textarea
          id="simple-textarea"
          className="simple-editor"
          value={content}
          onChange={e => onChange(encodeValue(false, lang, e.target.value))}
          placeholder="Start writing your note here..."
        />
      </div>
    )
  }

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Toolbar */}
      <div style={{
        padding: '8px 20px',
        borderBottom: '1px solid var(--border)',
        background: 'var(--bg-surface)',
        display: 'flex',
        alignItems: 'center',
        gap: 12,
      }}>
        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Mode:</span>
        <button
          className="filter-chip"
          onClick={() => onChange(encodeValue(false, lang, content))}
          style={{ borderRadius: 6, padding: '3px 10px', fontSize: 12 }}
        >
          📄 Plain Text
        </button>
        <button
          className="filter-chip active"
          onClick={() => onChange(encodeValue(true, lang, content))}
          style={{ borderRadius: 6, padding: '3px 10px', fontSize: 12 }}
        >
          💻 Code
        </button>
        <span style={{ width: 1, height: 16, background: 'var(--border)', margin: '0 4px' }} />
        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Language:</span>
        <select
          id="lang-select"
          value={lang}
          onChange={e => onChange(encodeValue(true, e.target.value, content))}
          style={{
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border)',
            borderRadius: 6,
            padding: '3px 8px',
            color: 'var(--text-primary)',
            fontSize: 12,
            cursor: 'pointer',
          }}
        >
          {LANGUAGES.map(l => (
            <option key={l.value} value={l.value}>{l.label}</option>
          ))}
        </select>
      </div>
      {/* CodeMirror */}
      <div ref={editorRef} style={{ flex: 1, overflow: 'hidden' }} id="codemirror-container" />
    </div>
  )
}
