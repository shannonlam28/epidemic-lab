import { bibliography } from './bibliography'

export function CitedParagraph({ text }: { text: string }) {
  return <p>{text.split(/(\*[^*]+\*|\[\d+\])/g).map((part, index) => {
    if (part.startsWith('*') && part.endsWith('*')) return <em key={index}>{part.slice(1, -1)}</em>
    const id = /^\[(\d+)\]$/.exec(part)?.[1]
    const source = id && bibliography.find((reference) => reference.id === Number(id))
    return source ? <a className="inline-citation" key={index} href={source.url}
      aria-label={`Reference ${source.id}, ${source.title}`}>{part}</a> : part
  })}</p>
}

export function ScientificReferences({ ids }: { ids?: readonly number[] }) {
  const references = ids ? bibliography.filter(({ id }) => ids.includes(id)) : bibliography
  return <ol className="scientific-references">
    {references.map(({ id, author, title, venue, url }) => (
      <li key={id} value={id}>
        {author}. <cite><a href={url}>{title}</a></cite>. {venue}.
      </li>
    ))}
  </ol>
}
