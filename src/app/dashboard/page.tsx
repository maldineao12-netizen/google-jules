'use client';
export const dynamic = 'force-dynamic';

import { useEffect, useState } from 'react'
import { DashboardLayout } from '@/components/dashboard/layout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { createClient } from '@/lib/supabase/client'
import {
  DollarSign,
  ShoppingCart,
  TrendingDown,
  PackageSearch
} from 'lucide-react'
import { SalesChart } from '@/components/dashboard/sales-chart'
import { format, subDays } from 'date-fns'
import { ptBR } from 'date-fns/locale'

export default function DashboardPage() {
  const [stats, setStats] = useState({
    totalSales: 0,
    totalInvestments: 0,
    profit: 0,
    lowStock: 0
  })
  const [chartData, setChartData] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    async function fetchStats() {
      setLoading(true)

      try {
        // Fetch total sales
        const { data: sales } = await supabase
          .from('sales')
          .select('total, created_at')

        const totalSalesValue = sales?.reduce((acc: number, sale: any) => acc + Number(sale.total), 0) || 0

        // Fetch total investments
        const { data: investments } = await supabase
          .from('investments')
          .select('valor')

        const totalInvestmentsValue = investments?.reduce((acc: number, inv: any) => acc + Number(inv.valor), 0) || 0

        // Fetch low stock products
        const { count: lowStock } = await supabase
          .from('products')
          .select('*', { count: 'exact', head: true })
          .lt('estoque', 5)

        setStats({
          totalSales: totalSalesValue,
          totalInvestments: totalInvestmentsValue,
          profit: totalSalesValue - totalInvestmentsValue,
          lowStock: lowStock || 0
        })

        // Process chart data (last 7 days)
        const last7Days = Array.from({ length: 7 }, (_, i) => {
          const date = subDays(new Date(), i)
          return {
            name: format(date, 'dd/MM', { locale: ptBR }),
            fullDate: format(date, 'yyyy-MM-dd'),
            total: 0
          }
        }).reverse()

        sales?.forEach((sale: any) => {
          const saleDate = format(new Date(sale.created_at), 'yyyy-MM-dd')
          const day = last7Days.find(d => d.fullDate === saleDate)
          if (day) {
            day.total += Number(sale.total)
          }
        })

        setChartData(last7Days)
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }

    fetchStats()
  }, [])

  const statCards = [
    {
      title: 'Vendas Totais',
      value: new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(stats.totalSales),
      icon: ShoppingCart,
      color: 'text-green-600',
      bgColor: 'bg-green-100 dark:bg-green-900/20'
    },
    {
      title: 'Investimentos',
      value: new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(stats.totalInvestments),
      icon: TrendingDown,
      color: 'text-red-600',
      bgColor: 'bg-red-100 dark:bg-red-900/20'
    },
    {
      title: 'Lucro Estimado',
      value: new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(stats.profit),
      icon: DollarSign,
      color: 'text-blue-600',
      bgColor: 'bg-blue-100 dark:bg-blue-900/20'
    },
    {
      title: 'Estoque Baixo',
      value: stats.lowStock,
      icon: PackageSearch,
      color: 'text-amber-600',
      bgColor: 'bg-amber-100 dark:bg-amber-900/20'
    }
  ]

  return (
    <DashboardLayout>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {statCards.map((card) => (
          <Card key={card.title}>
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {card.title}
              </CardTitle>
              <div className={`${card.bgColor} p-2 rounded-full`}>
                <card.icon className={`h-4 w-4 ${card.color}`} />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {loading ? '...' : card.value}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-7">
         <Card className="col-span-full lg:col-span-4">
            <CardHeader>
              <CardTitle>Vendas nos últimos 7 dias</CardTitle>
            </CardHeader>
            <CardContent className="pl-2">
               {loading ? (
                 <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                   Carregando gráfico...
                 </div>
               ) : (
                 <SalesChart data={chartData} />
               )}
            </CardContent>
         </Card>
         <Card className="col-span-full lg:col-span-3">
            <CardHeader>
              <CardTitle>Dicas do Agostinho</CardTitle>
            </CardHeader>
            <CardContent>
               <div className="space-y-4">
                  <div className="flex items-center gap-4 rounded-lg border p-4">
                     <div className="h-10 w-10 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold italic">A</div>
                     <div>
                        <p className="text-sm font-medium">&quot;Estoque é dinheiro parado!&quot;</p>
                        <p className="text-xs text-muted-foreground">Fique de olho nos produtos com estoque baixo.</p>
                     </div>
                  </div>
                  <div className="flex items-center gap-4 rounded-lg border p-4">
                     <div className="h-10 w-10 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold italic">A</div>
                     <div>
                        <p className="text-sm font-medium">&quot;O cliente tem sempre razão.&quot;</p>
                        <p className="text-xs text-muted-foreground">Mas o lucro é o que mantém a família unida.</p>
                     </div>
                  </div>
               </div>
            </CardContent>
         </Card>
      </div>
    </DashboardLayout>
  )
}
