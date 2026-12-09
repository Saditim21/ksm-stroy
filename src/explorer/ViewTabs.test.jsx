import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import ViewTabs from './ViewTabs'

// The two ways in (spec §7.8; extract §4.19): a tablist named „Как да
// търсите“, „По етажи“ and „Всички апартаменти“, with a roving tabindex and ←→.
// The selected tab is the parent's (the address's ?view, ExplorerSection).

const tab = (name) => screen.getByRole('tab', { name })

// The tabs with their value kept, as ExplorerSection keeps it in the address.
function Kept({ onChange, initial = 'visual' }) {
  const [value, setValue] = useState(initial)
  return (
    <ViewTabs
      value={value}
      idBase="v"
      onChange={(next) => {
        onChange(next)
        setValue(next)
      }}
    />
  )
}

describe('ViewTabs', () => {
  it('is a tablist named „Как да търсите“ with the tabs „По етажи“ and „Всички апартаменти“', () => {
    render(<ViewTabs value="visual" idBase="v" onChange={() => {}} />)
    const list = screen.getByRole('tablist', { name: 'Как да търсите' })
    expect(screen.getAllByRole('tab').map((each) => each.textContent)).toEqual(['По етажи', 'Всички апартаменти'])
    expect(list).toContainElement(tab('По етажи'))
  })

  it('marks the selected tab and keeps only it in the tab order', () => {
    const { rerender } = render(<ViewTabs value="visual" idBase="v" onChange={() => {}} />)
    expect(tab('По етажи')).toHaveAttribute('aria-selected', 'true')
    expect(tab('Всички апартаменти')).toHaveAttribute('aria-selected', 'false')
    expect(tab('По етажи')).toHaveAttribute('tabindex', '0')
    expect(tab('Всички апартаменти')).toHaveAttribute('tabindex', '-1')

    rerender(<ViewTabs value="list" idBase="v" onChange={() => {}} />)
    expect(tab('По етажи')).toHaveAttribute('aria-selected', 'false')
    expect(tab('Всички апартаменти')).toHaveAttribute('aria-selected', 'true')
    expect(tab('По етажи')).toHaveAttribute('tabindex', '-1')
    expect(tab('Всички апартаменти')).toHaveAttribute('tabindex', '0')
  })

  // Each tab controls its panel, which ExplorerSection names after idBase.
  it('names each tab’s panel', () => {
    render(<ViewTabs value="visual" idBase="v" onChange={() => {}} />)
    expect(tab('По етажи')).toHaveAttribute('id', 'v-tab-visual')
    expect(tab('По етажи')).toHaveAttribute('aria-controls', 'v-visual')
    expect(tab('Всички апартаменти')).toHaveAttribute('id', 'v-tab-list')
    expect(tab('Всички апартаменти')).toHaveAttribute('aria-controls', 'v-list')
  })

  it('selects „Всички апартаменти“ with ArrowRight, focusing it, and calls onChange(\'list\')', () => {
    const onChange = vi.fn()
    render(<Kept onChange={onChange} />)
    tab('По етажи').focus()

    fireEvent.keyDown(tab('По етажи'), { key: 'ArrowRight' })
    expect(onChange).toHaveBeenCalledWith('list')
    expect(document.activeElement).toBe(tab('Всички апартаменти'))
    expect(tab('Всички апартаменти')).toHaveAttribute('aria-selected', 'true')

    // ←, and → again from the last tab, go round to the other one.
    fireEvent.keyDown(tab('Всички апартаменти'), { key: 'ArrowLeft' })
    expect(onChange).toHaveBeenLastCalledWith('visual')
    expect(document.activeElement).toBe(tab('По етажи'))
    fireEvent.keyDown(tab('По етажи'), { key: 'ArrowLeft' })
    expect(onChange).toHaveBeenLastCalledWith('list')
    expect(document.activeElement).toBe(tab('Всички апартаменти'))
  })

  it('switches on a click', () => {
    const onChange = vi.fn()
    render(<Kept onChange={onChange} />)
    fireEvent.click(tab('Всички апартаменти'))
    expect(onChange).toHaveBeenCalledWith('list')
    expect(tab('Всички апартаменти')).toHaveAttribute('aria-selected', 'true')
  })

  // Ruling C8.8: while a switch waits for what it shows, the tab it left is
  // still the selected one. A click on it, or an arrow back to it, is passed
  // on, so the parent can call the waiting switch off (ExplorerSection, which
  // ignores the view it shows when no switch waits).
  it('passes a click on the selected tab on, and an arrow back to it', () => {
    const onChange = vi.fn()
    render(<ViewTabs value="visual" idBase="v" onChange={onChange} />)
    fireEvent.click(tab('По етажи'))
    expect(onChange).toHaveBeenLastCalledWith('visual')

    // The parent has not switched yet: → asks for the list and focuses it,
    // and ← asks for „По етажи“ again, the focus back on it.
    tab('По етажи').focus()
    fireEvent.keyDown(tab('По етажи'), { key: 'ArrowRight' })
    expect(onChange).toHaveBeenLastCalledWith('list')
    expect(document.activeElement).toBe(tab('Всички апартаменти'))
    fireEvent.keyDown(tab('Всички апартаменти'), { key: 'ArrowLeft' })
    expect(onChange).toHaveBeenLastCalledWith('visual')
    expect(document.activeElement).toBe(tab('По етажи'))
    expect(onChange).toHaveBeenCalledTimes(3)
  })

  it('leaves other keys alone', () => {
    const onChange = vi.fn()
    render(<Kept onChange={onChange} />)
    fireEvent.keyDown(tab('По етажи'), { key: 'ArrowDown' })
    fireEvent.keyDown(tab('По етажи'), { key: 'a' })
    expect(onChange).not.toHaveBeenCalled()
  })

  // The brass-l underline sits under the selected tab by CSS alone
  // (explorer.css: the tablist's data-view), so the prerendered HTML already
  // shows it in place.
  it('carries the selected view for the underline, hidden from assistive technology', () => {
    const { rerender } = render(<ViewTabs value="visual" idBase="v" onChange={() => {}} />)
    const list = screen.getByRole('tablist')
    expect(list).toHaveAttribute('data-view', 'visual')
    expect(list.querySelector('.toggle__bar')).toHaveAttribute('aria-hidden', 'true')
    rerender(<ViewTabs value="list" idBase="v" onChange={() => {}} />)
    expect(list).toHaveAttribute('data-view', 'list')
  })
})
