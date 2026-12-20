import { useEffect, useId, useRef, useState } from 'react';

// A ```mermaid block (`remarkMermaid` in vite.config.ts makes it `<Mermaid chart>`), drawn in the browser once it scrolls
// into view, and again when the theme changes.
export function Mermaid({ chart }: { chart: string }) {
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  const [svg, setSvg] = useState('');

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const root = document.documentElement;

    const draw = async () => {
      const { default: mermaid } = await import('mermaid');
      mermaid.initialize({
        startOnLoad: false,
        // Mermaid sizes each box by measuring its label in this font: it needs the stack the page draws with, not `inherit`.
        fontFamily: getComputedStyle(el).fontFamily,
        theme: root.classList.contains('dark') ? 'dark' : 'default',
      });
      setSvg((await mermaid.render(id, chart)).svg);
    };

    const themeObserver = new MutationObserver(draw);
    const viewObserver = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      viewObserver.disconnect();
      themeObserver.observe(root, { attributeFilter: ['class'] });
      void draw();
    });
    viewObserver.observe(el);
    return () => {
      viewObserver.disconnect();
      themeObserver.disconnect();
    };
  }, [chart, id]);

  return (
    // oxlint-disable-next-line react/no-danger -- the SVG Mermaid drew from a chart in our own pages.
    <div ref={ref} className='[&>svg]:mx-auto [&>svg]:mt-6' dangerouslySetInnerHTML={{ __html: svg }} />
  );
}
