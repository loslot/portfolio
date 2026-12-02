"use client";

/*
 * "Download CV" trigger. The editor modal (and the PDF renderer behind it) are loaded only when
 * the button is first used, so the public page bundle stays small. Visitors only choose what to
 * download; the content is managed in Admin → CV & documents.
 */
import dynamic from "next/dynamic";
import { useState } from "react";

import type { Portfolio } from "@/lib/api/types";

import { FillActionButton } from "./primitives";

const DocumentsModal = dynamic(() => import("@/components/documents/documents-modal").then((m) => m.DocumentsModal), { ssr: false });

export function CvDownload({ data }: { data: Portfolio }) {
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);

  return (
    <>
      <FillActionButton
        variant="outline"
        onClick={() => { setLoaded(true); setOpen(true); }}
        onPointerEnter={() => setLoaded(true)} // warm the chunk on hover
        aria-haspopup="dialog"
      >
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3v12m0 0l-4-4m4 4l4-4M4 20h16" /></svg>
        Download CV
      </FillActionButton>
      {loaded && <DocumentsModal open={open} onOpenChange={setOpen} data={data} />}
    </>
  );
}
