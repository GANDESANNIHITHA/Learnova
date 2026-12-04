import Modal from './Modal.jsx'
import { atTime, freeUsedUp } from './api.js'

// Free plan and the coming Premium plan. No payments are taken yet.
export default function PlansDialog({ usage, onClose }) {
  const limit = usage?.limit ?? 40, hours = usage?.waitHours ?? 7
  return (
    <Modal title="StudyMate plans" onClose={onClose}>
      <div className="plans">
        <section className="plan-card">
          <h3>Free</h3>
          <p className="price">$0</p>
          <ul>
            <li>{limit} AI tutor questions; when they are used up, more come back {hours} hours later</li>
            <li>Study planner, Improve low marks, study calendar and voice notes: unlimited</li>
          </ul>
          {usage && <p className="small">{freeUsedUp(usage) ? `All ${limit} used. More at ${atTime(usage.resetAt)}.` : `You have used ${usage.used} of ${limit}.`}</p>}
          <span className="tag">Your plan</span>
        </section>
        <section className="plan-card premium">
          <h3>Premium</h3>
          <p className="price">Coming soon</p>
          <ul>
            <li>Unlimited AI tutor questions, with no waiting</li>
            <li>Everything in Free</li>
          </ul>
          <button className="primary" disabled>Coming soon</button>
        </section>
      </div>
      <p className="hint small">Payments aren't available yet, so nothing can be bought or charged. The free count is kept in this browser.</p>
    </Modal>
  )
}
