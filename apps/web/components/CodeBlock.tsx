interface CodeBlockProps {
  code: string;
  language?: string;
  filename?: string;
}

export function CodeBlock({ code, filename }: CodeBlockProps) {
  return (
    <div className="overflow-hidden rounded-lg border border-gray-800">
      <div className="flex items-center gap-2 border-b border-gray-800 bg-black px-4 py-3">
        <div className="flex gap-1.5">
          <div className="h-3 w-3 rounded-full bg-gray-700" />
          <div className="h-3 w-3 rounded-full bg-gray-700" />
          <div className="h-3 w-3 rounded-full bg-gray-700" />
        </div>
        {filename && <span className="ml-2 font-mono text-xs text-gray-600">{filename}</span>}
      </div>
      <pre className="overflow-x-auto bg-black/40 p-6 text-sm leading-relaxed">
        <code className="font-mono text-gray-300">{code}</code>
      </pre>
    </div>
  );
}
