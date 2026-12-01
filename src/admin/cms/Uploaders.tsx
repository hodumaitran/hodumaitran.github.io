import { useId, useRef, useState, type DragEvent, type ReactNode } from "react";
import { FileText, ImageIcon, Images, Trash2, Upload } from "lucide-react";
import { Button } from "../ui/Button";
import { cn } from "../ui/cn";
import { useSignedUrl } from "../../cms/media/hooks";
import { removeMedia, type MediaAsset } from "../../cms/media/upload";
import { acceptAttribute, describeKinds, formatBytes, type FileKind } from "../../cms/media/validate";
import { useUploadFlow } from "./useUploadFlow";
import { MediaPicker } from "./MediaPicker";

/** Drag-and-drop target that is also a real button (keyboard + screen reader accessible). */
export function Dropzone({
  accept,
  disabled,
  onFile,
  describedBy,
  children,
}: {
  accept: string;
  disabled?: boolean;
  onFile: (file: File) => void;
  describedBy?: string;
  children: ReactNode;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const pick = (files: FileList | null) => {
    const f = files?.[0];
    if (f) onFile(f);
    if (input.current) input.current.value = ""; // allow re-selecting the same file
  };
  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    if (!disabled) pick(e.dataTransfer.files);
  };
  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        if (!disabled) setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={onDrop}
      className={cn(
        "rounded-md border border-dashed border-zinc-400 bg-zinc-50 transition-colors",
        over && "border-accent bg-accent-soft",
        disabled && "opacity-60",
      )}
    >
      <input ref={input} type="file" accept={accept} className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => pick(e.target.files)} />
      <button
        type="button"
        disabled={disabled}
        aria-describedby={describedBy}
        onClick={() => input.current?.click()}
        className="flex w-full flex-col items-center gap-1 rounded-md px-4 py-5 text-center text-[13px] text-zinc-700 hover:bg-zinc-100 disabled:cursor-not-allowed"
      >
        {children}
      </button>
    </div>
  );
}

function ProgressBar({ value }: { value: number }) {
  const pct = Math.round(value * 100);
  return (
    <div role="progressbar" aria-label="Upload progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-200">
      <div className="h-full bg-accent transition-[width]" style={{ width: `${pct}%` }} />
    </div>
  );
}

interface UploaderProps {
  value: MediaAsset | null;
  onChange: (asset: MediaAsset | null) => void;
  label?: string;
  disabled?: boolean;
  /** Offer "Choose existing" from the media library */
  allowPicker?: boolean;
  maxBytes?: number;
}

function useUploader(kinds: FileKind[], { value, onChange, maxBytes }: UploaderProps) {
  const flow = useUploadFlow(kinds, maxBytes);
  const uploadedHere = useRef(new Set<string>());
  const [removing, setRemoving] = useState(false);

  const upload = async (file: File) => {
    const asset = await flow.start(file);
    if (asset) {
      uploadedHere.current.add(asset.id);
      onChange(asset);
    }
  };

  /** Detach; if this control uploaded the file in this session, delete it too (best effort). */
  const remove = async () => {
    if (!value) return;
    setRemoving(true);
    try {
      if (uploadedHere.current.has(value.id)) {
        try {
          await removeMedia(flow.ctx.client, value);
        } catch {
          /* still referenced elsewhere: leave the file, just detach */
        }
      }
      onChange(null);
    } finally {
      setRemoving(false);
    }
  };
  return { flow, upload, remove, removing };
}

function UploadStatus({ flow, hintId }: { flow: ReturnType<typeof useUploadFlow>; hintId: string }) {
  return (
    <>
      {flow.status === "uploading" && (
        <div className="mt-2 flex items-center gap-2" role="status">
          <ProgressBar value={flow.progress} />
          <Button size="sm" variant="ghost" onClick={flow.cancel}>
            Cancel
          </Button>
        </div>
      )}
      {flow.error && (
        <p id={`${hintId}-err`} role="alert" className="mt-2 text-xs text-danger">
          {flow.error}
        </p>
      )}
    </>
  );
}

export function ImageUploader(props: UploaderProps) {
  const { value, label = "Image", disabled, allowPicker } = props;
  const hintId = useId();
  const { flow, upload, remove, removing } = useUploader(["image"], props);
  const { url } = useSignedUrl(value?.storage_path);
  const [picking, setPicking] = useState(false);

  return (
    <div>
      {value ? (
        <div className="flex items-start gap-3 rounded-md border border-zinc-200 bg-white p-2">
          <div className="flex h-20 w-28 shrink-0 items-center justify-center overflow-hidden rounded-sm bg-zinc-100">
            {url ? <img src={url} alt={value.alt_text || `Preview of ${value.original_name ?? "image"}`} className="h-full w-full object-cover" /> : <ImageIcon aria-hidden className="h-5 w-5 text-zinc-500" />}
          </div>
          <div className="min-w-0 flex-1 text-[13px]">
            <p className="truncate font-medium text-zinc-900">{value.original_name ?? value.storage_path}</p>
            <p className="text-xs text-zinc-600">
              {formatBytes(value.size_bytes)}
              {value.width && value.height ? ` · ${value.width}×${value.height}` : ""}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Button size="sm" variant="danger" loading={removing} disabled={disabled || flow.status === "uploading"} onClick={remove} aria-label={`Remove ${label}`}>
                <Trash2 aria-hidden className="h-3.5 w-3.5" /> Remove
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <>
          <Dropzone accept={acceptAttribute(["image"])} disabled={disabled || flow.status === "uploading"} onFile={upload} describedBy={hintId}>
            <Upload aria-hidden className="h-5 w-5 text-zinc-600" />
            <span className="font-medium text-zinc-900">Upload {label.toLowerCase()}</span>
            <span id={hintId} className="text-xs text-zinc-600">
              Drag a file here or click to browse. {describeKinds(["image"])}.
            </span>
          </Dropzone>
          {allowPicker && (
            <div className="mt-2">
              <Button size="sm" disabled={disabled} onClick={() => setPicking(true)}>
                <Images aria-hidden className="h-3.5 w-3.5" /> Choose existing
              </Button>
              <MediaPicker open={picking} onOpenChange={setPicking} kind="image" onSelect={(a) => props.onChange(a)} />
            </div>
          )}
        </>
      )}
      <UploadStatus flow={flow} hintId={hintId} />
    </div>
  );
}

export function FileUploader({ kinds = ["pdf"], ...props }: UploaderProps & { kinds?: FileKind[] }) {
  const { value, label = "File", disabled } = props;
  const hintId = useId();
  const { flow, upload, remove, removing } = useUploader(kinds, { ...props });
  const { url } = useSignedUrl(value?.storage_path);

  return (
    <div>
      {value ? (
        <div className="flex items-center gap-3 rounded-md border border-zinc-200 bg-white p-2.5">
          <FileText aria-hidden className="h-5 w-5 shrink-0 text-zinc-600" />
          <div className="min-w-0 flex-1 text-[13px]">
            <p className="truncate font-medium text-zinc-900">{value.original_name ?? value.storage_path}</p>
            <p className="text-xs text-zinc-600">{formatBytes(value.size_bytes)}</p>
          </div>
          {url && (
            <Button size="sm" asChild>
              <a href={url} target="_blank" rel="noopener noreferrer">
                Preview
              </a>
            </Button>
          )}
          <Button size="sm" variant="danger" loading={removing} disabled={disabled || flow.status === "uploading"} onClick={remove} aria-label={`Remove ${label}`}>
            <Trash2 aria-hidden className="h-3.5 w-3.5" /> Remove
          </Button>
        </div>
      ) : (
        <Dropzone accept={acceptAttribute(kinds)} disabled={disabled || flow.status === "uploading"} onFile={upload} describedBy={hintId}>
          <Upload aria-hidden className="h-5 w-5 text-zinc-600" />
          <span className="font-medium text-zinc-900">Upload {label.toLowerCase()}</span>
          <span id={hintId} className="text-xs text-zinc-600">
            Drag a file here or click to browse. {describeKinds(kinds)}.
          </span>
        </Dropzone>
      )}
      <UploadStatus flow={flow} hintId={hintId} />
    </div>
  );
}
