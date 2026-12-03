import { Fragment } from "react";

// Asistan metni için çok küçük biçimlendirme: paragraflar, satır sonları,
// **kalın** ve _italik_ (uyarı satırları). HTML yorumlanmaz; her parça düz
// metin olarak basılır.
export function RichText({ text }: { text: string }) {
  return (
    <div className="space-y-2">
      {text.split(/\n{2,}/).map((para, i) => (
        <p key={i}>
          {para.split("\n").map((line, j) => (
            <Fragment key={j}>
              {j > 0 ? <br /> : null}
              {inline(line)}
            </Fragment>
          ))}
        </p>
      ))}
    </div>
  );
}

function inline(line: string) {
  return line.split(/(\*\*[^*]+\*\*|_[^_]+_)/g).map((part, k) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) return <strong key={k}>{part.slice(2, -2)}</strong>;
    if (part.startsWith("_") && part.endsWith("_") && part.length > 2) return <em key={k} className="text-muted-foreground">{part.slice(1, -1)}</em>;
    return <Fragment key={k}>{part}</Fragment>;
  });
}
