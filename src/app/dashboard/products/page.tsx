'use client';
export const dynamic = 'force-dynamic';

import { useState, useEffect } from 'react'
import { DashboardLayout } from '@/components/dashboard/layout'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card'
import {
  Plus,
  Search,
  Edit,
  Trash2,
  Package,
  AlertCircle
} from 'lucide-react'
import { toast } from 'sonner'
import Image from 'next/image'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { ProductForm } from '@/components/products/product-form'

export default function ProductsPage() {
  const [products, setProducts] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [isAdmin, setIsAdmin] = useState(false)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState<any>(null)

  const supabase = createClient()

  useEffect(() => {
    async function fetchData() {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        if (user) {
          const { data: profile } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', user.id)
            .single()
          setIsAdmin(profile?.role === 'admin')
        }
        await fetchProducts()
      } catch (err) {
        console.error(err)
      }
    }
    fetchData()
  }, [])

  async function fetchProducts() {
    setLoading(true)
    let query = supabase.from('products').select('*')

    if (search) {
      query = query.ilike('nome', `%${search}%`)
    }

    const { data, error } = await query.order('nome')

    if (error) {
      toast.error('Erro ao carregar produtos')
    } else {
      setProducts(data || [])
    }
    setLoading(false)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir este produto?')) return

    const { error } = await supabase.from('products').delete().eq('id', id)

    if (error) {
      toast.error('Erro ao excluir produto')
    } else {
      toast.success('Produto excluído')
      fetchProducts()
    }
  }

  const handleEdit = (product: any) => {
    setEditingProduct(product)
    setIsDialogOpen(true)
  }

  const handleCreate = () => {
    setEditingProduct(null)
    setIsDialogOpen(true)
  }

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar produtos..."
              className="pl-10"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && fetchProducts()}
            />
          </div>
          <div className="flex items-center gap-2">
             <Button onClick={() => fetchProducts()} variant="outline">
                Buscar
             </Button>
             {isAdmin && (
                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                  <DialogTrigger asChild>
                    <Button className="bg-agostinho-red hover:bg-agostinho-red/90" onClick={handleCreate}>
                      <Plus className="mr-2 h-4 w-4" />
                      Novo Produto
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[600px]">
                    <DialogHeader>
                      <DialogTitle>{editingProduct ? 'Editar Produto' : 'Novo Produto'}</DialogTitle>
                    </DialogHeader>
                    <ProductForm
                      product={editingProduct}
                      onSuccess={() => {
                        setIsDialogOpen(false)
                        fetchProducts()
                      }}
                    />
                  </DialogContent>
                </Dialog>
             )}
          </div>
        </div>

        {loading ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {[...Array(8)].map((_, i) => (
              <Card key={i} className="animate-pulse">
                <div className="aspect-square bg-muted" />
                <CardHeader>
                  <div className="h-4 w-2/3 bg-muted rounded" />
                </CardHeader>
                <CardContent>
                  <div className="h-3 w-1/2 bg-muted rounded" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
             <Package className="h-12 w-12 mb-4 opacity-20" />
             <p>Nenhum produto encontrado.</p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {products.map((product) => (
              <Card key={product.id} className="overflow-hidden flex flex-col h-full hover:shadow-md transition-shadow">
                <div className="relative aspect-square bg-muted">
                  {product.url_da_imagem ? (
                    <Image
                      src={product.url_da_imagem}
                      alt={product.nome}
                      fill
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center">
                      <Package className="h-12 w-12 text-muted-foreground/30" />
                    </div>
                  )}
                  {product.estoque < 5 && (
                    <div className="absolute top-2 right-2 bg-amber-500 text-white text-[10px] font-bold px-2 py-1 rounded-full flex items-center gap-1">
                       <AlertCircle className="h-3 w-3" />
                       ESTOQUE BAIXO
                    </div>
                  )}
                </div>
                <CardHeader className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-lg line-clamp-1">{product.nome}</CardTitle>
                    <span className="text-sm font-bold text-primary">
                       {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(product.preco)}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">{product.categoria}</p>
                </CardHeader>
                <CardContent className="p-4 pt-0 flex-1">
                   <p className="text-sm text-muted-foreground line-clamp-2">{product.descricao}</p>
                </CardContent>
                <CardFooter className="p-4 pt-0 flex justify-between items-center border-t mt-auto">
                   <span className="text-xs font-medium">Estoque: {product.estoque}</span>
                   {isAdmin && (
                     <div className="flex items-center gap-2">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEdit(product)}>
                           <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                          onClick={() => handleDelete(product.id)}
                        >
                           <Trash2 className="h-4 w-4" />
                        </Button>
                     </div>
                   )}
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
