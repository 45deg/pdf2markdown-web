import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"
import { memo } from "react"

const markdownPlugins = [remarkGfm]

export const MarkdownPreview = memo(function MarkdownPreview({
  markdown,
  emptyText,
  imageSrcMap,
}: {
  markdown: string
  emptyText: string
  imageSrcMap?: Record<string, string>
}) {
  if (!markdown) {
    return <p className="text-muted-foreground text-sm">{emptyText}</p>
  }

  return (
    <div className="space-y-3 text-sm leading-relaxed [&_a]:underline [&_blockquote]:border-l-2 [&_blockquote]:pl-4 [&_code]:bg-muted [&_code]:px-1 [&_h1]:text-xl [&_h1]:font-semibold [&_h2]:text-lg [&_h2]:font-semibold [&_li]:ml-5 [&_ol]:list-decimal [&_p]:break-words [&_pre]:overflow-x-auto [&_pre]:border [&_pre]:p-3 [&_table]:w-full [&_table]:border-collapse [&_table]:overflow-hidden [&_table]:border [&_td]:border [&_td]:p-2 [&_th]:border [&_th]:bg-muted [&_th]:p-2 [&_ul]:list-disc">
      <ReactMarkdown
        remarkPlugins={markdownPlugins}
        components={{
          img: ({ src, alt, ...props }) => {
            const resolvedSrc = typeof src === "string" ? (imageSrcMap?.[src] ?? src) : src
            if (!resolvedSrc) {
              return null
            }

            return <img src={resolvedSrc} alt={alt ?? ""} {...props} />
          },
        }}
      >
        {markdown}
      </ReactMarkdown>
    </div>
  )
})
