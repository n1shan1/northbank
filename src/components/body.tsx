import { parseBody } from "@/lib/body";

export const Body = ({ text }: { text: string }) => (
  <div className="body">
    {parseBody(text).map((block, i) => block.kind === "heading" ? <h2 key={i}>{block.text}</h2> : block.kind === "list" ? <ul key={i}>{block.items.map((item, k) => <li key={k}>{item}</li>)}</ul> : <p key={i}>{block.text}</p>)}
  </div>
);
