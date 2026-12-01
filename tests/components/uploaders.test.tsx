// @vitest-environment jsdom
import "../setup/dom";
import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { FileUploader, ImageUploader } from "../../src/admin/cms/Uploaders";
import { MediaContextOverride } from "../../src/cms/media/hooks";
import type { CmsClient } from "../../src/cms/lib/supabase";
import type { MediaAsset } from "../../src/cms/media/upload";

// Validation happens BEFORE any network call, so these tests need no backend:
// the fake client below throws if anything tries to use it. Real uploads against
// Storage are covered in tests/media/upload.test.ts.
const guard = new Proxy({}, { get: () => { throw new Error("backend must not be touched when validation fails"); } }) as unknown as CmsClient;
const ctx = { client: guard, url: "http://127.0.0.1:1", anonKey: "anon" };

function renderWith(ui: ReactElement) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MediaContextOverride.Provider value={ctx}>{ui}</MediaContextOverride.Provider>
    </QueryClientProvider>,
  );
}

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0];
const make = (bytes: number[] | string, name: string, type: string) => new File([typeof bytes === "string" ? bytes : new Uint8Array(bytes)], name, { type });
const fileInput = (c: HTMLElement) => c.querySelector("input[type=file]") as HTMLInputElement;
const upload = (input: HTMLInputElement, file: File) => fireEvent.change(input, { target: { files: [file] } });

describe("ImageUploader validation", () => {
  it("offers a drop zone with the allowed types and size, and an accept filter without SVG", () => {
    const { container } = renderWith(<ImageUploader value={null} onChange={vi.fn()} label="Cover image" />);
    expect(screen.getByRole("button", { name: /Upload cover image/ })).toHaveAccessibleDescription(/PNG, JPEG, WebP up to 5\.0 MB/);
    const accept = fileInput(container).accept;
    expect(accept).toContain("image/png");
    expect(accept).not.toMatch(/svg|pdf/);
  });

  it.each([
    ["an SVG", () => make("<svg/>", "logo.svg", "image/svg+xml"), /SVG files cannot be uploaded/],
    ["an SVG disguised as PNG", () => make("<svg><script/></svg>", "logo.png", "image/png"), /markup/],
    ["a PDF in an image control", () => make("%PDF-1.4", "a.pdf", "application/pdf"), /not allowed here/],
    ["text with an image extension", () => make("hello", "a.png", "image/png"), /do not match/],
    ["an oversize image", () => new File([Buffer.concat([Buffer.from(PNG), Buffer.alloc(5 * 1024 * 1024)])], "big.png", { type: "image/png" }), /maximum is 5\.0 MB/],
    ["an empty file", () => make([], "a.png", "image/png"), /empty/],
  ])("rejects %s with a clear message and never calls onChange", async (_n, build, message) => {
    const onChange = vi.fn();
    const { container } = renderWith(<ImageUploader value={null} onChange={onChange} />);
    upload(fileInput(container), build());
    expect(await screen.findByRole("alert")).toHaveTextContent(message);
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
  });

  it("clears the error on the next attempt", async () => {
    const { container } = renderWith(<ImageUploader value={null} onChange={vi.fn()} />);
    upload(fileInput(container), make("<svg/>", "x.svg", "image/svg+xml"));
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    upload(fileInput(container), make("hello", "x.png", "image/png"));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent(/do not match/));
  });

  it("accepts drag-and-drop of a file onto the zone", async () => {
    const onChange = vi.fn();
    const { container } = renderWith(<ImageUploader value={null} onChange={onChange} />);
    const zone = screen.getByRole("button", { name: /Upload image/ }).parentElement!;
    fireEvent.drop(zone, { dataTransfer: { files: [make("<svg/>", "d.svg", "image/svg+xml")] } });
    expect(await screen.findByRole("alert")).toHaveTextContent(/SVG/); // reached validation => the drop was handled
    expect(container).toBeTruthy();
  });

  it("the zone is a real button: keyboard users can open the file chooser", async () => {
    const user = userEvent.setup();
    const { container } = renderWith(<ImageUploader value={null} onChange={vi.fn()} />);
    const click = vi.spyOn(fileInput(container), "click");
    await user.tab();
    expect(screen.getByRole("button", { name: /Upload image/ })).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(click).toHaveBeenCalled();
  });

  it("can be disabled", () => {
    renderWith(<ImageUploader value={null} onChange={vi.fn()} disabled />);
    expect(screen.getByRole("button", { name: /Upload image/ })).toBeDisabled();
  });
});

describe("FileUploader validation", () => {
  it("only accepts PDFs by default", async () => {
    const onChange = vi.fn();
    const { container } = renderWith(<FileUploader value={null} onChange={onChange} label="Resume PDF" />);
    expect(fileInput(container).accept).toBe("application/pdf,.pdf");
    upload(fileInput(container), make(PNG, "a.png", "image/png"));
    expect(await screen.findByRole("alert")).toHaveTextContent(/not allowed here/);
    upload(fileInput(container), make("not a pdf", "cv.pdf", "application/pdf"));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent(/do not match/));
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe("an attached file", () => {
  const asset = {
    id: "a1", storage_path: "11111111-1111-1111-1111-111111111111.png", original_name: "cover.png", mime_type: "image/png",
    size_bytes: 2048, width: 640, height: 480, alt_text: "A cover", published_at: null, created_by: null, source_path: null,
    created_at: "", updated_at: "",
  } as MediaAsset;

  it("shows name, size and dimensions with a Remove button that is named for the field", () => {
    renderWith(<ImageUploader value={asset} onChange={vi.fn()} label="Cover image" />);
    expect(screen.getByText("cover.png")).toBeInTheDocument();
    expect(screen.getByText("2.0 KB · 640×480")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Remove Cover image" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Upload/ })).not.toBeInTheDocument();
  });
});
