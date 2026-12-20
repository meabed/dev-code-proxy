import mdx from '@mdx-js/rollup';
import rehypeShiki from '@shikijs/rehype';
import tailwindcss from '@tailwindcss/vite';
import { tanstackStart } from '@tanstack/react-start/plugin/vite';
import viteReact from '@vitejs/plugin-react';
import rehypeSlug from 'rehype-slug';
import remarkGfm from 'remark-gfm';
import { visit } from 'unist-util-visit';
import { defineConfig } from 'vite';

import type { Root } from 'mdast';
import type { MdxJsxFlowElement } from 'mdast-util-mdx-jsx';

// ```mermaid blocks become `<Mermaid chart>`, the component the MDX provider supplies (`src/routes/__root.tsx`).
function remarkMermaid() {
  return (tree: Root) => {
    visit(tree, 'code', (node, index, parent) => {
      if (node.lang !== 'mermaid' || !parent || index === undefined) return;
      parent.children[index] = {
        type: 'mdxJsxFlowElement',
        name: 'Mermaid',
        attributes: [{ type: 'mdxJsxAttribute', name: 'chart', value: node.value }],
        children: [],
      } satisfies MdxJsxFlowElement;
    });
  };
}

export default defineConfig({
  build: {
    reportCompressedSize: false,
    target: 'es2022',
  },

  resolve: {
    tsconfigPaths: true,
    dedupe: ['react', 'react-dom'],
  },

  plugins: [
    // Why: MDX compiles to JSX before the React plugin and TanStack Start see the module.
    {
      enforce: 'pre',
      ...mdx({
        providerImportSource: '@mdx-js/react',
        remarkPlugins: [remarkGfm, remarkMermaid],
        rehypePlugins: [rehypeSlug, [rehypeShiki, { themes: { light: 'github-light', dark: 'github-dark' }, defaultLanguage: 'text', lazy: true }]],
      }),
    },
    // Every route is static: prerender each page to `<path>.html`, which Vercel's `cleanUrls` serves at `<path>`
    // (`/404` becomes the `404.html` Vercel answers for any other path).
    tanstackStart({
      prerender: { enabled: true, autoSubfolderIndex: false, crawlLinks: true, failOnError: true },
    }),
    tailwindcss(),
    viteReact({ include: /\.(mdx|tsx?)$/ }),
  ],
});
