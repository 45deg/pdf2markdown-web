import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@workspace/ui/components/collapsible"
import { Label } from "@workspace/ui/components/label"
import { Switch } from "@workspace/ui/components/switch"
import { FileCheck2, FileUp, SlidersHorizontal, WandSparkles } from "lucide-react"
import { useCallback, useState, type ChangeEvent, type DragEvent } from "react"

import { optionItems, type ConverterOptionsState, type Locale, type UiText } from "@/converter-content"

type ConverterInputPanelProps = {
  text: UiText
  locale: Locale
  loadedPdfName?: string
  autoApply: boolean
  options: ConverterOptionsState
  isConverting: boolean
  error: string
  applyDisabled: boolean
  onSelectFile: (file: File) => void | Promise<void>
  onAutoApplyChange: (checked: boolean) => void
  onOptionChange: (key: keyof ConverterOptionsState, checked: boolean) => void
  onApplyOptions: () => void
}

export function ConverterInputPanel({
  text,
  locale,
  loadedPdfName,
  autoApply,
  options,
  isConverting,
  error,
  applyDisabled,
  onSelectFile,
  onAutoApplyChange,
  onOptionChange,
  onApplyOptions,
}: ConverterInputPanelProps) {
  const [isDragging, setIsDragging] = useState(false)
  const [isOptionsOpen, setIsOptionsOpen] = useState(false)

  const handleInputChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0]
      if (!file) {
        return
      }

      void onSelectFile(file)
      event.currentTarget.value = ""
    },
    [onSelectFile]
  )

  const handleDrop = useCallback(
    (event: DragEvent<HTMLLabelElement>) => {
      event.preventDefault()
      setIsDragging(false)
      const file = event.dataTransfer.files?.[0]
      if (!file) {
        return
      }

      void onSelectFile(file)
    },
    [onSelectFile]
  )

  return (
    <Card>
      <Collapsible open={isOptionsOpen} onOpenChange={setIsOptionsOpen}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileUp className="size-4" />
            {text.inputTitle}
          </CardTitle>
          <CardDescription>{text.inputDescription}</CardDescription>
          <CardAction>
            <CollapsibleTrigger asChild>
              <Button type="button" variant="outline">
                <SlidersHorizontal className="size-4" />
                {isOptionsOpen ? text.hideOptions : text.showOptions}
              </Button>
            </CollapsibleTrigger>
          </CardAction>
        </CardHeader>

        <CardContent className="space-y-4">
          <input
            id="pdf-input"
            type="file"
            accept="application/pdf"
            className="hidden"
            onChange={handleInputChange}
          />

          <label
            htmlFor="pdf-input"
            onDragEnter={() => setIsDragging(true)}
            onDragOver={(event) => {
              event.preventDefault()
              setIsDragging(true)
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`block cursor-pointer border-2 border-dashed p-8 text-center transition-colors ${
              isDragging
                ? "border-primary bg-primary/5"
                : "border-muted-foreground/30 hover:border-primary/60"
            }`}
          >
            <p className="font-medium">{text.dropTitle}</p>
            <p className="text-muted-foreground mt-1 text-sm">{text.dropHint}</p>
          </label>

          <p className="text-muted-foreground flex items-center gap-2 text-xs">
            <FileCheck2 className="size-4" />
            {text.loadedPdf}: {loadedPdfName ?? text.notLoaded}
          </p>

          <CollapsibleContent className="space-y-4 border-t pt-4">
            <div className="bg-background flex items-center justify-between gap-3 border p-3">
              <Label htmlFor="option-auto-apply">{text.autoApply}</Label>
              <Switch
                id="option-auto-apply"
                checked={autoApply}
                onCheckedChange={onAutoApplyChange}
              />
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              {optionItems.map((item) => {
                const fieldId = `option-${item.key}`

                return (
                  <div
                    key={item.key}
                    className="bg-background flex items-center justify-between gap-3 border p-3"
                  >
                    <div className="space-y-1">
                      <Label htmlFor={fieldId}>{item.label[locale]}</Label>
                      <p className="text-muted-foreground text-xs">{item.description[locale]}</p>
                    </div>
                    <Switch
                      id={fieldId}
                      checked={options[item.key]}
                      onCheckedChange={(checked) => onOptionChange(item.key, checked)}
                    />
                  </div>
                )
              })}
            </div>

            <div className="flex justify-end">
              <Button type="button" variant="outline" disabled={applyDisabled} onClick={onApplyOptions}>
                <WandSparkles className="size-4" />
                {text.applyOptions}
              </Button>
            </div>
          </CollapsibleContent>

          {isConverting ? <p className="text-sm">{text.converting}</p> : null}
          {error ? <p className="text-destructive text-sm">{error}</p> : null}
        </CardContent>
      </Collapsible>
    </Card>
  )
}
