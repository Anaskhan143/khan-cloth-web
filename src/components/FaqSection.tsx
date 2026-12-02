import { useContent } from '../context/ContentContext'
import { shop } from '../data/shop'

export function FaqSection() {
  const { faqs } = useContent()

  return (
    <section id="faq" className="sec">
      <div className="wrap split split-wide">
        <div>
          <h2>Questions</h2>
          <div className="faq">
            {faqs.map((item, i) => (
              <details key={item.id} open={i === 0}>
                <summary>{item.question}</summary>
                <p>{item.answer}</p>
              </details>
            ))}
          </div>
        </div>
        <aside className="note-card">
          <h3>{shop.returns.title}</h3>
          <ul>
            {shop.returns.points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </aside>
      </div>
    </section>
  )
}
