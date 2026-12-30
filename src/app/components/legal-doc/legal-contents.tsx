'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@shared/styles/cn';
import { collapsibleContents } from './legal-doc-outline';

interface ContentsProps {
  label: string;
  items: { id: string; title: string }[];
}

export function LegalContents({ label, items }: ContentsProps) {
  const collapsible = collapsibleContents(items.length);
  const [expanded, setExpanded] = useState(false);
  const [active, setActive] = useState(-1);
  const [listFocused, setListFocused] = useState(false);
  const list = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 980px)');
    const sections = items.map(({ id }) => document.getElementById(id));

    function update() {
      if (!desktop.matches) {
        setActive(-1);

        return;
      }
      // Match the browser's fragment position, allowing for subpixel rounding.
      const padding = getComputedStyle(document.documentElement).scrollPaddingTop;
      const margin = sections[0] ? getComputedStyle(sections[0]).scrollMarginTop : '0';
      const readingLine = parseFloat(padding) + parseFloat(margin) + 1;
      const atEnd =
        window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1;
      const index = atEnd
        ? sections.length - 1
        : sections.findLastIndex(
            (section) => section && section.getBoundingClientRect().top <= readingLine,
          );

      setActive(Math.max(0, index));
    }
    update();
    window.addEventListener('scroll', update);
    window.addEventListener('resize', update);

    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [items]);

  useEffect(() => {
    const box = list.current;
    const link = box?.children[active];

    if (!box || !link || listFocused) {
      return;
    }

    function reveal(container: HTMLElement, item: Element) {
      const bounds = container.getBoundingClientRect();
      const { top, bottom } = item.getBoundingClientRect();

      if (top < bounds.top) {
        container.scrollTop += top - bounds.top;
      } else if (bottom > bounds.bottom) {
        container.scrollTop += bottom - bounds.bottom;
      }
    }

    const observer = new ResizeObserver(() => reveal(box, link));

    observer.observe(box);

    return () => observer.disconnect();
  }, [active, listFocused]);

  return (
    <nav
      id="doc-contents"
      aria-label={label}
      className="flex min-w-0 flex-col gap-3 min-[980px]:sticky min-[980px]:top-22 min-[980px]:max-h-[calc(100dvh-6.5rem)]"
    >
      <div
        className={cn(
          'smallcaps text-xs font-semibold',
          collapsible && 'hidden min-[980px]:block noscript:block',
        )}
      >
        {label}
      </div>
      {collapsible && (
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls="doc-links"
          onClick={() => setExpanded(!expanded)}
          className="smallcaps flex cursor-pointer items-center justify-between rounded-xl border border-rule px-4 py-3 text-xs font-semibold min-[980px]:hidden noscript:hidden"
        >
          {label}
          <span
            aria-hidden="true"
            className={cn('size-2 rotate-45 border-r-2 border-b-2', expanded && 'rotate-225')}
          />
        </button>
      )}
      <div
        ref={list}
        id="doc-links"
        onFocus={() => setListFocused(true)}
        onBlur={() => setListFocused(false)}
        className={cn(
          'flex-wrap gap-2 min-[980px]:flex min-[980px]:flex-col min-[980px]:flex-nowrap min-[980px]:gap-0.5 min-[980px]:overflow-y-auto',
          collapsible && !expanded ? 'hidden noscript:flex' : 'flex',
        )}
      >
        {items.map(({ id, title }, index) => (
          <a
            key={id}
            href={'#' + id}
            aria-current={active === index ? 'location' : undefined}
            className="ff-ui block max-w-full shrink-0 rounded-full border border-rule px-3.5 py-2 text-sm leading-[1.3] text-ink-mute min-[980px]:rounded-none min-[980px]:border-0 min-[980px]:border-s-2 min-[980px]:py-1.75 min-[980px]:pe-0 min-[980px]:text-[15px] min-[980px]:focus-visible:-outline-offset-2 min-[980px]:aria-[current=location]:border-accent min-[980px]:aria-[current=location]:font-semibold min-[980px]:aria-[current=location]:text-ink"
          >
            {title}
          </a>
        ))}
      </div>
    </nav>
  );
}
