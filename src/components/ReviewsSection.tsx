import { useContent } from '../context/ContentContext'

export function ReviewsSection() {
  const { reviews } = useContent()
  if (!reviews.length) return null

  return (
    <section id="reviews" className="sec">
      <div className="wrap">
        <h2 className="center">What customers say</h2>
        <ul className="reviews">
          {reviews.map((review) => (
            <li key={review.id}>
              <p>“{review.text}”</p>
              <span>
                {review.name} · {review.city}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
