import { Link } from 'react-router-dom'
import { PageHeader } from '../components/ui'

export const NotFound = () => (
  <>
    <PageHeader title="Not found" lead="That page or venture is not in this workspace." />
    <Link className="underline" to="/">Back to Headquarters</Link>
  </>
)
