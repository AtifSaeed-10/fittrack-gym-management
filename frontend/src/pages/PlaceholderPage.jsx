import { Card } from '../components/ui/Card'

export default function PlaceholderPage({ title }) {
  return (
    <Card className="p-8">
      <h2 className="text-xl font-semibold">{title}</h2>
      <p className="mt-2 max-w-md text-sm text-navy-500">
        This page hasn't been built yet. It will be added in a later step.
      </p>
    </Card>
  )
}
