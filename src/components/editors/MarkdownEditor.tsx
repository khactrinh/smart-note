'use client'

import dynamic from 'next/dynamic'
import '@uiw/react-md-editor/markdown-editor.css'
import '@uiw/react-markdown-preview/markdown.css'

// Dynamically import to avoid SSR issues
const MDEditor = dynamic(
  () => import('@uiw/react-md-editor'),
  { ssr: false, loading: () => <div style={{ height: '100%', background: 'var(--bg-base)' }} /> }
)

interface Props {
  value: string
  onChange: (val: string) => void
}

export default function MarkdownEditor({ value, onChange }: Props) {
  return (
    <div
      data-color-mode="dark"
      style={{ height: '100%', display: 'flex', flexDirection: 'column' }}
      id="markdown-editor-container"
    >
      <MDEditor
        value={value}
        onChange={val => onChange(val || '')}
        height="100%"
        style={{
          flex: 1,
          borderRadius: 0,
          border: 'none',
        }}
        preview="live"
        visibleDragbar={false}
      />
    </div>
  )
}
