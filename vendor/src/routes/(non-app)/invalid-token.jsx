import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/(non-app)/invalid-token')({
  component: RouteComponent,
})

function RouteComponent() {
  return <div>Hello "/invalidToken"!</div>
}
