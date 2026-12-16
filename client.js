window.__ModuleLoader__.load({
  id: '@local/dsh-composer-height',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useState, useEffect, useRef } = React

    const NS = 'composerHeight'
    const DEFAULT_MAX_HEIGHT = 336
    const ANIM_MS = 240
    const EASE = 'cubic-bezier(0.22, 0.61, 0.36, 1)'

    const DICT = {
      zh: {
        label: '输入框高度',
        collapse: '收起输入框',
        expand: '展开输入框',
      },
      en: {
        label: 'Composer height',
        collapse: 'Collapse composer',
        expand: 'Expand composer',
      },
    }

    const CSS = `
.dch-anchor{position:absolute;top:8px;right:8px;z-index:4;display:flex;line-height:0;}
.dch-toggle{appearance:none;-webkit-appearance:none;display:grid;place-items:center;flex:none;box-sizing:border-box;width:32px;height:32px;padding:0;margin:0;border:none;border-radius:999px;corner-shape:round;background:var(--dsw-specific-selector);color:var(--dsw-alias-label-primary);cursor:pointer;transition:background .12s ease;}
@media (hover:hover){.dch-toggle:hover{background:var(--dsw-alias-interactive-bg-hover-solid);}}
.dch-toggle:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary);outline-offset:2px;}
.dch-glyph{display:block;flex:none;}
@media (prefers-reduced-motion:reduce){.dch-toggle{transition:none;}}
`

    function useLocaleTick(locale) {
      const [, setTick] = useState(0)
      useEffect(() => {
        if (!locale || typeof locale.subscribe !== 'function') return undefined
        const off = locale.subscribe(() => setTick(x => x + 1))
        return typeof off === 'function' ? off : undefined
      }, [locale])
    }

    function ResizeGlyph({ collapsed }) {
      // Bottom-left and top-right diagonal arrows.
      // Expanded: arrowheads point inward (click to collapse);
      // Collapsed: arrowheads point outward to the corners (click to expand).
      const d = collapsed
        ? 'M10 14 4 20M4 20h4.5M4 20v-4.5M14 10l6-6M20 4h-4.5M20 4v4.5'
        : 'M4 20l6-6M10 14H5.5M10 14v4.5M20 4l-6 6M14 10h4.5M14 10V5.5'
      return h('svg', { className: 'dch-glyph', width: 14, height: 14, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true' },
        h('path', { d }),
      )
    }

    function CollapseButton({ t, locale, sessionId }) {
      useLocaleTick(locale)
      const [tall, setTall] = useState(false)
      const [collapsed, setCollapsed] = useState(false)
      const hostRef = useRef(null)
      const seatRef = useRef(null)
      const inputRef = useRef(null)
      const scrollRef = useRef(null)
      const baseRef = useRef(36)
      const originalPadRef = useRef('')
      const animRef = useRef(null)

      useEffect(() => {
        const host = hostRef.current
        if (!host) return undefined
        const anchor = host.closest('[data-composer-overlay]')
        const card = anchor && anchor.parentElement
        const seat = card && card.closest('[class*="composerSeat"]')
        const input = card && card.querySelector('[contenteditable="true"]')
        const scroll = card && card.querySelector('[data-input-scroll]')
        if (!seat || !input || !scroll) return undefined
        seatRef.current = seat
        inputRef.current = input
        scrollRef.current = scroll
        originalPadRef.current = input.style.paddingRight
        setTall(false)
        setCollapsed(false)

        let raf = 0
        const measure = () => {
          const cs = window.getComputedStyle(input)
          const minH = parseFloat(cs.minHeight) || 36
          const lineH = parseFloat(cs.lineHeight) || 24
          const padTop = parseFloat(cs.paddingTop) || 0
          const base = Math.max(minH, padTop + lineH)
          baseRef.current = base
          const height = input.getBoundingClientRect().height || input.scrollHeight || 0
          const isTall = height > base + 1
          setTall(isTall)
          if (!isTall) setCollapsed(false)
        }
        const schedule = () => {
          if (raf) return
          raf = requestAnimationFrame(() => { raf = 0; measure() })
        }
        measure()
        const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(schedule) : null
        if (ro) ro.observe(input)
        const mo = typeof MutationObserver !== 'undefined' ? new MutationObserver(schedule) : null
        if (mo) mo.observe(input, { subtree: true, childList: true, characterData: true })
        window.addEventListener('resize', schedule)
        return () => {
          if (raf) cancelAnimationFrame(raf)
          if (ro) ro.disconnect()
          if (mo) mo.disconnect()
          window.removeEventListener('resize', schedule)
          if (animRef.current) { try { animRef.current.cancel() } catch { /* ignore */ } animRef.current = null }
          seat.style.removeProperty('--dsh-composer-text-max-height')
          scroll.style.height = ''
          input.style.paddingRight = originalPadRef.current
          seatRef.current = null
          inputRef.current = null
          scrollRef.current = null
        }
      }, [sessionId])

      useEffect(() => {
        const seat = seatRef.current
        const input = inputRef.current
        const scroll = scrollRef.current
        if (!seat || !input || !scroll) return
        input.style.paddingRight = tall ? '48px' : originalPadRef.current
        if (!tall) {
          if (animRef.current) { try { animRef.current.cancel() } catch { /* ignore */ } animRef.current = null }
          scroll.style.height = ''
          seat.style.removeProperty('--dsh-composer-text-max-height')
          setCollapsed(false)
        }
      }, [tall])

      const toggle = () => {
        const seat = seatRef.current
        const scroll = scrollRef.current
        if (!seat || !scroll) return
        const reduced = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
        if (animRef.current) {
          try { animRef.current.cancel() } catch { /* ignore */ }
          animRef.current = null
        }
        const from = scroll.getBoundingClientRect().height
        const base = baseRef.current
        if (!collapsed) {
          // Collapse to the empty-input single-line height.
          setCollapsed(true)
          if (reduced || typeof scroll.animate !== 'function') {
            scroll.style.height = ''
            seat.style.setProperty('--dsh-composer-text-max-height', base + 'px', 'important')
            return
          }
          seat.style.setProperty('--dsh-composer-text-max-height', Math.max(from, base) + 'px', 'important')
          scroll.style.height = from + 'px'
          const anim = scroll.animate([{ height: from + 'px' }, { height: base + 'px' }], { duration: ANIM_MS, easing: EASE })
          animRef.current = anim
          anim.onfinish = () => {
            if (animRef.current !== anim) return
            animRef.current = null
            scroll.style.height = ''
            seat.style.setProperty('--dsh-composer-text-max-height', base + 'px', 'important')
          }
        } else {
          // Expand back toward the natural content height, capped by DSH's default max.
          setCollapsed(false)
          const target = Math.min(scroll.scrollHeight, DEFAULT_MAX_HEIGHT)
          seat.style.removeProperty('--dsh-composer-text-max-height')
          if (reduced || typeof scroll.animate !== 'function') {
            scroll.style.height = ''
            return
          }
          scroll.style.height = from + 'px'
          const anim = scroll.animate([{ height: from + 'px' }, { height: Math.max(target, from) + 'px' }], { duration: ANIM_MS, easing: EASE })
          animRef.current = anim
          anim.onfinish = () => {
            if (animRef.current !== anim) return
            animRef.current = null
            scroll.style.height = ''
          }
        }
      }

      if (!tall) {
        return h('span', { ref: hostRef, className: 'dch-anchor', 'aria-hidden': 'true', style: { display: 'contents' } })
      }
      const label = collapsed ? t('expand') : t('collapse')
      return h('span', { ref: hostRef, className: 'dch-anchor' },
        h('style', null, CSS),
        h('button', {
          type: 'button', className: 'dch-toggle', 'aria-label': label, title: label, 'aria-pressed': collapsed,
          onMouseDown: (e) => { e.preventDefault(); e.stopPropagation() },
          onClick: (e) => { e.stopPropagation(); toggle() },
        }, h(ResizeGlyph, { collapsed })),
      )
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        const t = ctx.locale.bind(NS)
        ctx.effect(() => {
          const offs = [
            ctx.locale.register(NS, 'zh', DICT.zh),
            ctx.locale.register(NS, 'en', DICT.en),
          ]
          return () => { for (const off of offs) { try { if (typeof off === 'function') off() } catch { /* ignore */ } } }
        }, 'composer-height: locale dictionaries')

        ctx.effect(() => {
          // Remove any global cap left by the previous slider version of this plugin.
          document.querySelectorAll('style[data-dsh-plugin="composer-height"]').forEach(el => el.remove())
        }, 'composer-height: clear legacy global cap')

        const Control = (props) => h(CollapseButton, { ...props, t, locale: ctx.locale })
        ctx.slots.inject('conversation.input.overlay', () => ctx.slots.register({
          name: 'conversation.input.overlay', id: 'composer-height-toggle', order: 20, label: () => t('label'),
        }, Control))
      },
    }
  },
})
