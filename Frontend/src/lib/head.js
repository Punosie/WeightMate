import { useEffect } from "react";

/** Tab title for pages behind sign-in. Public pages get theirs from lib/seo.js at build time. */
export const useTitle = (title) => { useEffect(() => { document.title = title ? `${title} | WeightMate` : "WeightMate"; }, [title]); };
