import type { ReactNode } from 'react'

interface ToolSectionProps {
  title: string
  children: ReactNode
}

export function ToolSection({ title, children }: ToolSectionProps) {
  return (
    <section className="tool-section">
      <h2 className="tool-section__title">{title}</h2>
      <div className="tool-section__body">{children}</div>
    </section>
  )
}
