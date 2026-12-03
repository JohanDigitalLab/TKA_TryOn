"use client";

import { useLayoutEffect, useRef } from "react";
import { materialContentHtml } from "@/lib/material-content.mjs";
import "./material-content.css";
import { hydrateLegacyMath, hydrateMaterialMath } from "@/lib/admin/material-math.mjs";

export default function LearningMaterial({ value = "" }) {
  const root = useRef(null);
  useLayoutEffect(() => {
    // Plain legacy prose (including inequalities) stays literal; rich HTML is sanitized.
    const html = materialContentHtml(value);
    root.current.innerHTML = html;
    hydrateMaterialMath(root.current);
    hydrateLegacyMath(root.current);
  }, [value]);
  return <div ref={root} className="material-content" />;
}
