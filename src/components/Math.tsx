import { useMemo } from "react";
import katex from "katex";

interface Props {
  math: string;
  block?: boolean;
}

/**
 * Rendert LaTeX direkt über katex.renderToString.
 * Zuverlässiger als react-katex bei Environments wie pmatrix.
 */
export function Math({ math, block = false }: Props) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(math, {
        displayMode: block,
        throwOnError: false,
        errorColor: "#b91c1c",
      });
    } catch {
      return math;
    }
  }, [math, block]);

  return (
    <span
      className={block ? "math-block" : "math-inline"}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
