import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { IssueList } from './IssueList'
import { sampleReport } from '@/test/fixtures'

describe('检查明细筛选', () => {
  it('可按严重级别筛选', () => {
    render(<IssueList issues={sampleReport().issues} />)
    fireEvent.click(screen.getByRole('button', { name: /警告/ }))
    expect(screen.getByText('Meta Description')).toBeInTheDocument()
    expect(screen.queryByText('HTTP 状态码')).not.toBeInTheDocument()
  })

  it('可按关键词搜索建议', () => {
    render(<IssueList issues={sampleReport().issues} />)
    fireEvent.change(screen.getByLabelText('搜索检查项或建议'), { target: { value: 'Schema' } })
    expect(screen.getByText('结构化数据')).toBeInTheDocument()
    expect(screen.queryByText('HTTP 状态码')).not.toBeInTheDocument()
  })

  it('可按 GEO 类别筛选', () => {
    render(<IssueList issues={sampleReport().issues} />)
    fireEvent.change(screen.getByRole('combobox', { name: '按类别筛选' }), { target: { value: 'geo' } })
    expect(screen.getByText('直接答案前置')).toBeInTheDocument()
    expect(screen.queryByText('HTTP 状态码')).not.toBeInTheDocument()
  })

  it('表格行可按需展开说明、建议和影响', () => {
    render(<IssueList issues={sampleReport().issues} />)
    expect(screen.getByRole('table', { name: 'SEO 与 GEO 检查明细' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '展开 Meta Description 详情' }))
    expect(screen.getByText('摘要影响点击率。')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '收起 Meta Description 详情' })).toHaveAttribute('aria-expanded', 'true')
  })
})
