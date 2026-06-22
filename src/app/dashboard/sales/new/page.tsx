'use client';
export const dynamic = 'force-dynamic';

import { useState, useEffect } from 'react'
import { DashboardLayout } from '@/components/dashboard/layout'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card'
import {
  Plus,
  Search,
  Trash2,
  ShoppingCart,
  Minus,
  CheckCircle2,
  Loader2
} from 'lucide-react'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'

interface CartItem {
  id: string
  nome: string
  preco: number
  quantidade: number
  estoque: number
}

export default function NewSalePage() {
  const [products, setProducts] = useState<any[]>([])
  const [search, setSearch] = useState('')
  const [cart, setCart] = useState<CartItem[]>([])
  const [cliente, setCliente] = useState('')
  const [descontoExtra, setDescontoExtra] = useState(0)
  const [loading, setLoading] = useState(false)
  const supabase = createClient()
  const router = useRouter()

  useEffect(() => {
    fetchProducts()
  }, [])

  async function fetchProducts() {
    try {
      let query = supabase.from('products').select('*').gt('estoque', 0)

      if (search) {
        query = query.ilike('nome', `%${search}%`)
      }

      const { data } = await query.order('nome').limit(5)
      setProducts(data || [])
    } catch (err) {
      console.error(err)
    }
  }

  const addToCart = (product: any) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id)
      if (existing) {
        if (existing.quantidade >= product.estoque) {
          toast.error('Estoque insuficiente')
          return prev
        }
        return prev.map(item =>
          item.id === product.id
            ? { ...item, quantidade: item.quantidade + 1 }
            : item
        )
      }
      return [...prev, {
        id: product.id,
        nome: product.nome,
        preco: product.preco,
        quantidade: 1,
        estoque: product.estoque
      }]
    })
  }

  const removeFromCart = (id: string) => {
    setCart(prev => prev.filter(item => item.id !== id))
  }

  const updateQuantity = (id: string, delta: number) => {
    setCart(prev => prev.map(item => {
      if (item.id === id) {
        const newQty = item.quantidade + delta
        if (newQty < 1) return item
        if (newQty > item.estoque) {
          toast.error('Estoque insuficiente')
          return item
        }
        return { ...item, quantidade: newQty }
      }
      return item
    }))
  }

  const subtotal = cart.reduce((acc: number, item: any) => acc + (item.preco * item.quantidade), 0)
  const total = Math.max(0, subtotal - descontoExtra)

  const handleSubmit = async () => {
    if (cart.length === 0) {
      toast.error('Carrinho vazio')
      return
    }

    setLoading(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Não autenticado')

      // Call atomic RPC function
      const { error: rpcError } = await supabase.rpc('process_sale', {
        p_user_id: user.id,
        p_cliente: cliente,
        p_total: total,
        p_desconto_extra: descontoExtra,
        p_items: cart.map((item: any) => ({
          product_id: item.id,
          quantidade: item.quantidade,
          preco_unitario: item.preco,
          nome_produto: item.nome
        }))
      })

      if (rpcError) throw rpcError

      toast.success('Venda realizada com sucesso!')
      router.push('/dashboard')
    } catch (error: any) {
      toast.error('Erro ao realizar venda', { description: error.message })
    } finally {
      setLoading(false)
    }
  }

  return (
    <DashboardLayout>
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left: Product Selection */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Produtos</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
               <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Buscar produto por nome..."
                    className="pl-10"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    onKeyUp={() => fetchProducts()}
                  />
               </div>

               <div className="grid gap-2">
                  {products.map(product => (
                    <div key={product.id} className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 transition-colors">
                       <div>
                          <p className="font-medium">{product.nome}</p>
                          <p className="text-xs text-muted-foreground">Estoque: {product.estoque} | {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(product.preco)}</p>
                       </div>
                       <Button size="sm" onClick={() => addToCart(product)} variant="outline">
                          <Plus className="h-4 w-4" />
                       </Button>
                    </div>
                  ))}
                  {products.length === 0 && search && (
                    <p className="text-sm text-center py-4 text-muted-foreground">Nenhum produto encontrado.</p>
                  )}
               </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Carrinho</CardTitle>
            </CardHeader>
            <CardContent>
               {cart.length === 0 ? (
                 <div className="flex flex-col items-center justify-center py-10 text-muted-foreground">
                    <ShoppingCart className="h-10 w-10 mb-2 opacity-20" />
                    <p>O carrinho está vazio.</p>
                 </div>
               ) : (
                 <div className="space-y-4">
                    {cart.map((item: any) => (
                      <div key={item.id} className="flex items-center justify-between border-b pb-4">
                         <div className="flex-1">
                            <p className="font-medium">{item.nome}</p>
                            <p className="text-sm text-muted-foreground">
                               {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(item.preco)} x {item.quantidade}
                            </p>
                         </div>
                         <div className="flex items-center gap-3">
                            <div className="flex items-center border rounded-md">
                               <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => updateQuantity(item.id, -1)}>
                                  <Minus className="h-3 w-3" />
                               </Button>
                               <span className="w-8 text-center text-sm">{item.quantidade}</span>
                               <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => updateQuantity(item.id, 1)}>
                                  <Plus className="h-3 w-3" />
                               </Button>
                            </div>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => removeFromCart(item.id)}>
                               <Trash2 className="h-4 w-4" />
                            </Button>
                         </div>
                      </div>
                    ))}
                 </div>
               )}
            </CardContent>
          </Card>
        </div>

        {/* Right: Summary & Checkout */}
        <div className="space-y-6">
          <Card className="sticky top-24">
            <CardHeader>
              <CardTitle>Resumo da Venda</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
               <div className="space-y-2">
                  <Label htmlFor="cliente">Cliente (Opcional)</Label>
                  <Input id="cliente" placeholder="Nome do cliente" value={cliente} onChange={e => setCliente(e.target.value)} />
               </div>
               <div className="space-y-2">
                  <Label htmlFor="desconto">Desconto Extra (R$)</Label>
                  <Input id="desconto" type="number" value={descontoExtra} onChange={e => setDescontoExtra(Number(e.target.value))} />
               </div>

               <div className="border-t pt-4 space-y-2">
                  <div className="flex justify-between text-sm">
                     <span>Subtotal</span>
                     <span>{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-sm text-red-600">
                     <span>Desconto</span>
                     <span>-{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(descontoExtra)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-lg pt-2 border-t">
                     <span>Total</span>
                     <span>{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(total)}</span>
                  </div>
               </div>
            </CardContent>
            <CardFooter>
               <Button
                className="w-full bg-agostinho-red hover:bg-agostinho-red/90 h-12 text-lg"
                disabled={cart.length === 0 || loading}
                onClick={handleSubmit}
               >
                  {loading ? (
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="mr-2 h-5 w-5" />
                  )}
                  Finalizar Venda
               </Button>
            </CardFooter>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  )
}
