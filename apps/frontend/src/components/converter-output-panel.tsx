import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@workspace/ui/components/tabs"
import { Copy, Download, Eye, FileText } from "lucide-react"
import { useState } from "react"

import { type CopyStatus, type UiText } from "@/converter-content"
import { MarkdownPreview } from "@/components/markdown-preview"

type ConverterOutputPanelProps = {
  text: UiText
  markdown: string
  copyStatus: CopyStatus
  onCopy: () => void | Promise<void>
  onDownload: () => void
}

export function ConverterOutputPanel({
  text,
  markdown,
  copyStatus,
  onCopy,
  onDownload,
}: ConverterOutputPanelProps) {
  const [tab, setTab] = useState("markdown")
  const scrollableOutputClassName =
    "border-input bg-background max-h-[60svh] overflow-auto border p-4 xl:max-h-[calc(100svh-300px)]"

  return (
    <Card className="flex flex-col">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="size-4" />
          {text.outputTitle}
        </CardTitle>
        <CardDescription>{text.outputDescription}</CardDescription>
        <CardAction className="flex items-center gap-2">
          <Button type="button" variant="outline" onClick={() => void onCopy()} disabled={!markdown}>
            <Copy className="size-4" />
            {copyStatus === "copied" ? text.copied : text.copyOutput}
          </Button>
          <Button type="button" variant="outline" onClick={onDownload} disabled={!markdown}>
            <Download className="size-4" />
            {text.download}
          </Button>
        </CardAction>
      </CardHeader>

      <CardContent className="flex-1 min-h-0">
        <Tabs value={tab} onValueChange={setTab} className="h-full">
          <TabsList variant="line">
            <TabsTrigger value="markdown">
              <FileText className="size-4" />
              {text.markdownTab}
            </TabsTrigger>
            <TabsTrigger value="preview">
              <Eye className="size-4" />
              {text.previewTab}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="markdown" className="mt-3">
            <div className={scrollableOutputClassName}>
              {markdown ? (
                <pre className="min-w-full whitespace-pre-wrap break-words font-mono text-xs leading-relaxed">
                  {markdown}
                </pre>
              ) : (
                <p className="text-muted-foreground text-sm">{text.markdownPlaceholder}</p>
              )}
            </div>
          </TabsContent>

          <TabsContent value="preview" className="mt-3">
            <div className={scrollableOutputClassName}>
              <MarkdownPreview markdown={markdown} emptyText={text.previewPlaceholder} />
            </div>
          </TabsContent>
        </Tabs>
        {copyStatus === "failed" ? (
          <p className="text-destructive mt-2 text-xs">{text.copyFailed}</p>
        ) : null}
      </CardContent>
    </Card>
  )
}
