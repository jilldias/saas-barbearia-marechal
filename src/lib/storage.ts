import { supabase } from './supabase'

const bucket = 'marechal-media'
const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp'])
const maxFileSize = 5 * 1024 * 1024

export async function uploadMedia(file: File, folder: string) {
  if (!supabase) throw new Error('Supabase não está configurado.')
  if (!allowedTypes.has(file.type)) throw new Error('Formato inválido. Use JPG, PNG ou WEBP.')
  if (file.size > maxFileSize) throw new Error('A imagem deve ter no máximo 5 MB.')

  const extension = file.name.split('.').pop()?.toLowerCase() || 'img'
  const path = `${folder}/${crypto.randomUUID()}.${extension}`
  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    contentType: file.type,
    upsert: false,
  })
  if (error) throw new Error(`Falha no upload: ${error.message}`)

  return {
    path,
    publicUrl: supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl,
  }
}

export async function removeMedia(path: string) {
  if (!supabase) throw new Error('Supabase não está configurado.')
  const { error } = await supabase.storage.from(bucket).remove([path])
  if (error) throw new Error(`Falha ao remover imagem: ${error.message}`)
}

export function mediaPathFromPublicUrl(url: string) {
  const marker = `/storage/v1/object/public/${bucket}/`
  const index = url.indexOf(marker)
  return index < 0 ? null : decodeURIComponent(url.slice(index + marker.length))
}
