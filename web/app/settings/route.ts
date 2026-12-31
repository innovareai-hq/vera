import type { NextRequest } from 'next/server'
import { createClient } from '@/utils/supabase/server'

function redirectTo(path: string) {
  // Keep the redirect on the public origin even behind a reverse proxy.
  return new Response(null, {
    status: 307,
    headers: { Location: path, 'Cache-Control': 'private, no-store' },
  })
}

export async function GET(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { search, searchParams } = request.nextUrl

  if (!user) {
    return redirectTo(`/login?next=${encodeURIComponent(`/settings${search}`)}`)
  }

  // With the caller's session, projects_select requires org membership or
  // direct membership in this project. Never trust org_id from the callback.
  const projects = supabase.from('projects').select('slug').eq('is_archived', false)
  const projectId = searchParams.get('project_id')
  const target = projectId !== null
    ? projects.eq('id', projectId)
    : projects
        .order('is_default', { ascending: false })
        .order('is_starred', { ascending: false })
        .order('updated_at', { ascending: false })

  const { data } = await target.limit(1).maybeSingle()
  if (!data?.slug) return redirectTo('/spaces')

  return redirectTo(`/p/${encodeURIComponent(data.slug)}/settings${search}`)
}
