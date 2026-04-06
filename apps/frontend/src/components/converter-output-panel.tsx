import type { ExtractedImage } from "@pdf2md/core"
import { BlobReader, BlobWriter, ZipWriter } from "@zip.js/zip.js"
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
import { Copy, Download, Eye, FileText, Images, LoaderCircle } from "lucide-react"
import { useCallback, useEffect, useState } from "react"

import { type CopyStatus, type UiText } from "@/converter-content"
import { MarkdownPreview } from "@/components/markdown-preview"

type ConverterOutputPanelProps = {
  text: UiText
  markdown: string
  images: ExtractedImage[]
  showImagesTab: boolean
  outputBaseName: string
  isConverting: boolean
  copyStatus: CopyStatus
  onCopy: () => void | Promise<void>
  onDownload: () => void
}

function formatByteSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function triggerDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = fileName
  document.body.append(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

function createImageBlob(image: ExtractedImage): Blob {
  return new Blob([Uint8Array.from(image.bytes)], { type: image.mimeType })
}

export function ConverterOutputPanel({
  text,
  markdown,
  images,
  showImagesTab,
  outputBaseName,
  isConverting,
  copyStatus,
  onCopy,
  onDownload,
}: ConverterOutputPanelProps) {
  const [tab, setTab] = useState("markdown")
  const [assetDownloadError, setAssetDownloadError] = useState("")
  const [isCreatingZip, setIsCreatingZip] = useState(false)
  const [imageSrcMap, setImageSrcMap] = useState<Record<string, string>>({})
  const scrollableOutputClassName =
    "border-input bg-background max-h-[60svh] overflow-auto border p-4 xl:max-h-[calc(100svh-300px)]"

  useEffect(() => {
    const nextImageSrcMap: Record<string, string> = {}

    for (const image of images) {
      const imageBlob = createImageBlob(image)
      nextImageSrcMap[image.path] = URL.createObjectURL(imageBlob)
    }
    setImageSrcMap(nextImageSrcMap)

    return () => {
      for (const imageSrc of Object.values(nextImageSrcMap)) {
        URL.revokeObjectURL(imageSrc)
      }
    }
  }, [images])

  useEffect(() => {
    if (!showImagesTab && tab === "images") {
      setTab("markdown")
    }
  }, [showImagesTab, tab])

  const handleDownloadImage = useCallback(
    (image: ExtractedImage) => {
      setAssetDownloadError("")

      try {
        const imageBlob = createImageBlob(image)
        triggerDownload(imageBlob, image.name)
      } catch {
        setAssetDownloadError(text.imageDownloadFailed)
      }
    },
    [text.imageDownloadFailed]
  )

  const handleDownloadImagesZip = useCallback(async () => {
    if (images.length === 0 || isCreatingZip) {
      return
    }

    setAssetDownloadError("")
    setIsCreatingZip(true)
    try {
      const zipWriter = new ZipWriter(new BlobWriter("application/zip"))

      for (const image of images) {
        const imageBlob = createImageBlob(image)
        await zipWriter.add(image.path, new BlobReader(imageBlob))
      }

      const zipBlob = await zipWriter.close()
      triggerDownload(zipBlob, `${outputBaseName}-images.zip`)
    } catch {
      setAssetDownloadError(text.imageDownloadFailed)
    } finally {
      setIsCreatingZip(false)
    }
  }, [images, isCreatingZip, outputBaseName, text.imageDownloadFailed])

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

      <CardContent className="relative flex-1 min-h-0">
        <div className={isConverting ? "opacity-40" : undefined}>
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
              {showImagesTab ? (
                <TabsTrigger value="images">
                  <Images className="size-4" />
                  {text.imagesTab}
                </TabsTrigger>
              ) : null}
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
                <MarkdownPreview
                  markdown={markdown}
                  emptyText={text.previewPlaceholder}
                  imageSrcMap={imageSrcMap}
                />
              </div>
            </TabsContent>

            {showImagesTab ? (
              <TabsContent value="images" className="mt-3">
                <div className={scrollableOutputClassName}>
                  {images.length > 0 ? (
                    <div className="space-y-3">
                      <div className="flex justify-end">
                        <Button
                          type="button"
                          variant="outline"
                          disabled={isConverting || isCreatingZip}
                          onClick={() => void handleDownloadImagesZip()}
                        >
                          <Download className="size-4" />
                          {isCreatingZip ? text.creatingZip : text.downloadImagesZip}
                        </Button>
                      </div>
                      <div className="grid gap-3 md:grid-cols-2">
                        {images.map((image) => (
                          <article key={image.id} className="bg-background space-y-3 border p-3">
                            {imageSrcMap[image.path] ? (
                              <img
                                src={imageSrcMap[image.path]}
                                alt={image.name}
                                className="bg-muted max-h-56 w-full object-contain"
                                loading="lazy"
                              />
                            ) : null}
                            <div className="space-y-1 text-xs">
                              <p className="truncate font-medium">{image.path}</p>
                              <p className="text-muted-foreground">
                                {text.imagePageLabel}: {image.page}
                              </p>
                              <p className="text-muted-foreground">
                                {text.imageDimensionsLabel}: {image.width} x {image.height} px
                              </p>
                              <p className="text-muted-foreground">
                                {text.imageFileSizeLabel}: {formatByteSize(image.byteSize)}
                              </p>
                            </div>
                            <Button
                              type="button"
                              variant="outline"
                              disabled={isConverting}
                              onClick={() => handleDownloadImage(image)}
                            >
                              <Download className="size-4" />
                              {text.downloadImage}
                            </Button>
                          </article>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <p className="text-muted-foreground text-sm">{text.imagesPlaceholder}</p>
                  )}
                </div>
              </TabsContent>
            ) : null}
          </Tabs>
        </div>
        {isConverting ? (
          <div className="bg-background/75 absolute inset-0 z-20 flex items-center justify-center">
            <p className="text-muted-foreground flex items-center gap-2 text-sm">
              <LoaderCircle className="size-4 animate-spin" />
              {text.converting}
            </p>
          </div>
        ) : null}
        {copyStatus === "failed" ? (
          <p className="text-destructive mt-2 text-xs">{text.copyFailed}</p>
        ) : null}
        {assetDownloadError ? <p className="text-destructive mt-2 text-xs">{assetDownloadError}</p> : null}
      </CardContent>
    </Card>
  )
}
