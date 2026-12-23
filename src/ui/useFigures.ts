import { useEffect, type RefObject } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { figure, view } from '../store'
gsap.registerPlugin(ScrollTrigger)
/** As each marked section passes the middle of the screen, the paper swarm takes its shape. */
export function useFigures(root: RefObject<HTMLElement | null>, still: boolean, first: string, deps: unknown[]) {
  useEffect(() => {
    scrollTo(0, 0); figure(first, 0)
    const ctx = gsap.context(() => {
      ScrollTrigger.create({ start: 0, end: 'max', onUpdate: s => { view.turn = s.progress * 5; view.wake() } })
      gsap.utils.toArray<HTMLElement>('[data-figure]').forEach((el, i, all) => {
        const on = () => figure(el.dataset.figure!, i), next = all[i + 1]
        ScrollTrigger.create({ trigger: el, start: 'top 62%', ...(next ? { endTrigger: next, end: 'top 62%' } : { end: 'max' }), onEnter: on, onEnterBack: on, onLeaveBack: () => { if (!i) figure(first, 0) } })
      })
      if (!still) gsap.utils.toArray<HTMLElement>('article > h2, article > section, article > .problem, article > .book, article > pre, .widget').forEach(el => gsap.from(el, { y: 46, opacity: 0, rotateX: -14, transformPerspective: 900, transformOrigin: '50% 0', duration: 0.7, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 94%', once: true } }))
    }, root)
    const grow = new ResizeObserver(() => ScrollTrigger.refresh()); if (root.current) grow.observe(root.current) // answers opening change the length
    return () => { grow.disconnect(); ctx.revert(); view.turn = 0 }
  }, deps) // eslint-disable-line
}
