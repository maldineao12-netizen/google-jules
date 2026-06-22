'use client'

import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import * as z from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  DialogFooter,
} from '@/components/ui/dialog'
import { Loader2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'

const productSchema = z.object({
  nome: z.string().min(1, 'Nome é obrigatório'),
  descricao: z.string(),
  preco: z.string().min(1, 'Preço é obrigatório'),
  desconto: z.string(),
  estoque: z.string().min(1, 'Estoque é obrigatório'),
  categoria: z.string().min(1, 'Categoria é obrigatória'),
})

type ProductValues = {
  nome: string
  descricao: string
  preco: string
  desconto: string
  estoque: string
  categoria: string
}

interface ProductFormProps {
  product?: any
  onSuccess: () => void
}

export function ProductForm({ product, onSuccess }: ProductFormProps) {
  const [loading, setLoading] = useState(false)
  const [imageFile, setImageFile] = useState<File | null>(null)
  const supabase = createClient()

  const form = useForm<ProductValues>({
    resolver: zodResolver(productSchema) as any,
    defaultValues: {
      nome: product?.nome || '',
      descricao: product?.descricao || '',
      preco: product?.preco?.toString() || '0',
      desconto: product?.desconto?.toString() || '0',
      estoque: product?.estoque?.toString() || '0',
      categoria: product?.categoria || '',
    },
  })

  async function onSubmit(data: ProductValues) {
    setLoading(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      let url_da_imagem = product?.url_da_imagem

      if (imageFile) {
        const fileExt = imageFile.name.split('.').pop()
        const fileName = `${Date.now()}-${Math.floor(Math.random() * 1000)}.${fileExt}`
        const { error: uploadError } = await supabase.storage
          .from('products')
          .upload(fileName, imageFile)

        if (uploadError) {
          toast.error('Erro ao enviar imagem')
          return
        }

        const { data: { publicUrl } } = supabase.storage
          .from('products')
          .getPublicUrl(fileName)

        url_da_imagem = publicUrl
      }

      const productData = {
        nome: data.nome,
        descricao: data.descricao,
        preco: parseFloat(data.preco),
        desconto: parseFloat(data.desconto),
        estoque: parseInt(data.estoque),
        categoria: data.categoria,
        url_da_imagem,
        criado_por: user.id,
      }

      if (product?.id) {
        const { error } = await supabase
          .from('products')
          .update(productData)
          .eq('id', product.id)
        if (error) throw error
        toast.success('Produto atualizado')
      } else {
        const { error } = await supabase
          .from('products')
          .insert(productData)
        if (error) throw error
        toast.success('Produto criado')
      }

      onSuccess()
    } catch (error: any) {
      toast.error('Erro ao salvar produto', { description: error.message })
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2 col-span-2">
          <Label htmlFor="nome">Nome</Label>
          <Input id="nome" {...form.register('nome')} disabled={loading} />
        </div>
        <div className="space-y-2 col-span-2">
          <Label htmlFor="descricao">Descrição</Label>
          <Input id="descricao" {...form.register('descricao')} disabled={loading} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="preco">Preço (R$)</Label>
          <Input id="preco" type="number" step="0.01" {...form.register('preco')} disabled={loading} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="desconto">Desconto (%)</Label>
          <Input id="desconto" type="number" {...form.register('desconto')} disabled={loading} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="estoque">Estoque Inicial</Label>
          <Input id="estoque" type="number" {...form.register('estoque')} disabled={loading} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="categoria">Categoria</Label>
          <Input id="categoria" {...form.register('categoria')} disabled={loading} />
        </div>
        <div className="space-y-2 col-span-2">
          <Label htmlFor="image">Foto do Produto</Label>
          <div className="flex items-center gap-4">
             <Input
                id="image"
                type="file"
                accept="image/*"
                onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                disabled={loading}
             />
          </div>
        </div>
      </div>
      <DialogFooter>
        <Button type="submit" className="bg-agostinho-red hover:bg-agostinho-red/90" disabled={loading}>
          {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Salvar Produto
        </Button>
      </DialogFooter>
    </form>
  )
}
