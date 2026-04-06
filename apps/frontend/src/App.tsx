import { Button } from "@workspace/ui/components/button"
import type { ExtractedImage } from "@pdf2md/core"
import { ExternalLink, FileText, Languages } from "lucide-react"
import { useCallback, useState } from "react"

import {
  defaultOptions,
  toCoreOption,
  uiText,
  type ConverterOptionsState,
  type CopyStatus,
  type LoadedPdf,
  type Locale,
} from "@/converter-content"
import { ConverterInputPanel } from "@/components/converter-input-panel"
import { ConverterOutputPanel } from "@/components/converter-output-panel"

export function App() {
  const [locale, setLocale] = useState<Locale>("en")
  const [markdown, setMarkdown] = useState("")
  const [error, setError] = useState("")
  const [isConverting, setIsConverting] = useState(false)
  const [autoApply, setAutoApply] = useState(true)
  const [copyStatus, setCopyStatus] = useState<CopyStatus>("idle")
  const [options, setOptions] = useState<ConverterOptionsState>(defaultOptions)
  const [loadedPdf, setLoadedPdf] = useState<LoadedPdf | null>(null)
  const [images, setImages] = useState<ExtractedImage[]>([])

  const text = uiText[locale]
  const outputBaseName = loadedPdf?.name.replace(/\.pdf$/i, "") || "converted"

  const convertLoadedPdf = useCallback(
    async (pdf: LoadedPdf, nextOptions: ConverterOptionsState) => {
      setError("")
      setIsConverting(true)
      setCopyStatus("idle")

      try {
        const { convertPdfToMarkdownWithAssets } = await import("@pdf2md/core")
        const result = await convertPdfToMarkdownWithAssets(pdf.bytes, toCoreOption(nextOptions))
        setMarkdown(result.markdown)
        setImages(result.images)
      } catch (nextError) {
        setImages([])
        if (nextError instanceof Error) {
          setError(nextError.message)
        } else {
          setError(text.convertError)
        }
      } finally {
        setIsConverting(false)
      }
    },
    [text.convertError]
  )

  const updateOption = useCallback(
    (key: keyof ConverterOptionsState, checked: boolean) => {
      setOptions((prev) => {
        const next = { ...prev, [key]: checked }
        if (autoApply && loadedPdf) {
          void convertLoadedPdf(loadedPdf, next)
        }
        return next
      })
    },
    [autoApply, convertLoadedPdf, loadedPdf]
  )

  const handleCopy = useCallback(async () => {
    if (!markdown) {
      return
    }

    try {
      await navigator.clipboard.writeText(markdown)
      setCopyStatus("copied")
      setTimeout(() => setCopyStatus("idle"), 1600)
    } catch {
      setCopyStatus("failed")
    }
  }, [markdown])

  const handleDownload = useCallback(() => {
    if (!markdown) {
      return
    }

    const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = `${outputBaseName}.md`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }, [markdown, outputBaseName])

  const handleFile = useCallback(
    async (file: File) => {
      const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")
      if (!isPdf) {
        setError(text.selectPdfError)
        return
      }

      try {
        const arrayBuffer = await file.arrayBuffer()
        const nextPdf = { name: file.name, bytes: new Uint8Array(arrayBuffer) }
        setLoadedPdf(nextPdf)
        await convertLoadedPdf(nextPdf, options)
      } catch (nextError) {
        if (nextError instanceof Error) {
          setError(nextError.message)
        } else {
          setError(text.readPdfError)
        }
      }
    },
    [convertLoadedPdf, options, text.readPdfError, text.selectPdfError]
  )

  const handleApplyOptions = useCallback(() => {
    if (!loadedPdf) {
      return
    }

    void convertLoadedPdf(loadedPdf, options)
  }, [convertLoadedPdf, loadedPdf, options])

  const handleAutoApplyChange = useCallback(
    (checked: boolean) => {
      setAutoApply(checked)
      if (checked && loadedPdf) {
        void convertLoadedPdf(loadedPdf, options)
      }
    },
    [convertLoadedPdf, loadedPdf, options]
  )

  return (
    <div className="mx-auto flex min-h-svh w-full max-w-7xl flex-col gap-6 p-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <h1 className="flex items-center gap-2 text-2xl font-semibold">
            <FileText className="size-6" />
            {text.title}
          </h1>
          <p className="text-muted-foreground text-sm">{text.subtitle}
            {" "}
            {text.poweredBy}
            {" "}
            <a
              href="https://mupdf.com/mupdf-js"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 underline underline-offset-2"
            >
              {text.mupdfJs}
            </a>
            <span className="mx-1 text-muted-foreground">|</span>
            <a href="https://github.com/45deg/pdf2markdown-web" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline underline-offset-2">
              Source
            </a>
          </p>
        </div>
        <div className="space-y-2">
          <p className="text-muted-foreground flex items-center justify-end gap-1 text-right text-xs">
            <Languages className="size-3.5" />
            {text.language}
          </p>
          <div className="flex gap-2">
            <Button
              type="button"
              variant={locale === "ja" ? "default" : "outline"}
              onClick={() => setLocale("ja")}
            >
              JA
            </Button>
            <Button
              type="button"
              variant={locale === "en" ? "default" : "outline"}
              onClick={() => setLocale("en")}
            >
              EN
            </Button>
          </div>
        </div>
      </header>

      <div className="grid gap-6 xl:grid-cols-[3fr_7fr]">
        <ConverterInputPanel
          text={text}
          locale={locale}
          loadedPdfName={loadedPdf?.name}
          autoApply={autoApply}
          options={options}
          isConverting={isConverting}
          error={error}
          applyDisabled={autoApply || !loadedPdf || isConverting}
          onSelectFile={handleFile}
          onAutoApplyChange={handleAutoApplyChange}
          onOptionChange={updateOption}
          onApplyOptions={handleApplyOptions}
        />

        <ConverterOutputPanel
          text={text}
          markdown={markdown}
          images={images}
          showImagesTab={options.extractImages}
          outputBaseName={outputBaseName}
          isConverting={isConverting}
          copyStatus={copyStatus}
          onCopy={handleCopy}
          onDownload={handleDownload}
        />
      </div>
    </div>
  )
}
