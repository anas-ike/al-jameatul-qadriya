import { useEffect } from "react";

export function useDocument(title: string) {
  useEffect(() => { document.title = title; }, [title]);
}
