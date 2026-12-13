// Guarda en el repositorio (un solo commit) y Vercel vuelve a publicar la página.
const REPO = process.env.GITHUB_REPO || 'melanymendoza1/ford-report'
const RAMA = 'main'

async function gh(ruta: string, opciones: RequestInit = {}, crudo = false) {
  const r = await fetch(`${process.env.GITHUB_API || 'https://api.github.com'}/repos/${REPO}/${ruta}`, {
    ...opciones,
    cache: 'no-store',
    headers: {
      Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
      Accept: crudo ? 'application/vnd.github.raw+json' : 'application/vnd.github+json',
      'User-Agent': 'ford-report-admin',
    },
  })
  if (!r.ok) throw new Error(`GitHub ${r.status}`)
  return r.json()
}

export const cabeza = async (): Promise<string> => (await gh(`git/ref/heads/${RAMA}`)).object.sha
export const leerGithub = (nombre: string, sha: string) => gh(`contents/public/${nombre}?ref=${sha}`, {}, true)

export async function publicar(base: string, archivos: Record<string, unknown>) {
  const commit = await gh(`git/commits/${base}`)
  const tree = await gh('git/trees', {
    method: 'POST',
    body: JSON.stringify({ base_tree: commit.tree.sha, tree: Object.entries(archivos).map(([n, d]) => ({ path: `public/${n}`, mode: '100644', type: 'blob', content: JSON.stringify(d, null, 1) })) }),
  })
  const nuevo = await gh('git/commits', { method: 'POST', body: JSON.stringify({ message: 'Cambios publicados desde el admin de modelos', tree: tree.sha, parents: [base] }) })
  await gh(`git/refs/heads/${RAMA}`, { method: 'PATCH', body: JSON.stringify({ sha: nuevo.sha }) })
}
