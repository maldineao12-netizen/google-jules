'use client';
export const dynamic = 'force-dynamic';

import { useState, useEffect } from 'react'
import { DashboardLayout } from '@/components/dashboard/layout'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Download,
  FileSpreadsheet,
  Loader2,
  TrendingUp,
  TrendingDown,
  CircleDollarSign
} from 'lucide-react'
import { toast } from 'sonner'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'

export default function ReportsPage() {
  const [sales, setSales] = useState<any[]>([])
  const [investments, setInvestments] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  const supabase = createClient()

  useEffect(() => {
    async function fetchData() {
      setLoading(true)
      try {
        const { data: { user } } = await supabase.auth.getUser()
        if (user) {
          const { data: profile } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', user.id)
            .single()

          // Fetch sales
          let salesQuery = supabase.from('sales').select('*').order('created_at', { ascending: false })
          // If not admin, only see own sales (though RLS should handle this, let's be explicit)
          if (profile?.role !== 'admin') {
            salesQuery = salesQuery.eq('user_id', user.id)
          }
          const { data: salesData } = await salesQuery
          setSales(salesData || [])

          // Fetch investments
          let invQuery = supabase.from('investments').select('*').order('data', { ascending: false })
          if (profile?.role !== 'admin') {
            invQuery = invQuery.eq('user_id', user.id)
          }
          const { data: invData } = await invQuery
          setInvestments(invData || [])
        }
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  const totalSales = sales.reduce((acc: number, sale: any) => acc + Number(sale.total), 0)
  const totalInvestments = investments.reduce((acc: number, inv: any) => acc + Number(inv.valor), 0)
  const netProfit = totalSales - totalInvestments

  const exportToCSV = (data: any[], filename: string) => {
    if (data.length === 0) {
      toast.error('Não há dados para exportar')
      return
    }

    const headers = Object.keys(data[0]).join(',')
    const rows = data.map(obj =>
      Object.values(obj).map(val =>
        typeof val === 'string' ? `"${val.replace(/"/g, '""')}"` : val
      ).join(',')
    ).join('\n')

    const csvContent = `data:text/csv;charset=utf-8,${headers}\n${rows}`
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', `${filename}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <h2 className="text-2xl font-bold">Relatórios e Exportação</h2>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => exportToCSV(sales, 'vendas')}>
              <FileSpreadsheet className="mr-2 h-4 w-4" />
              Exportar Vendas
            </Button>
            <Button variant="outline" onClick={() => exportToCSV(investments, 'investimentos')}>
              <Download className="mr-2 h-4 w-4" />
              Exportar Investimentos
            </Button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid gap-4 md:grid-cols-3">
           <Card>
              <CardHeader className="pb-2">
                 <CardTitle className="text-sm font-medium text-muted-foreground flex items-center justify-between">
                    Total em Vendas
                    <TrendingUp className="h-4 w-4 text-green-600" />
                 </CardTitle>
              </CardHeader>
              <CardContent>
                 <div className="text-2xl font-bold text-green-600">
                    {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(totalSales)}
                 </div>
              </CardContent>
           </Card>
           <Card>
              <CardHeader className="pb-2">
                 <CardTitle className="text-sm font-medium text-muted-foreground flex items-center justify-between">
                    Total em Investimentos
                    <TrendingDown className="h-4 w-4 text-red-600" />
                 </CardTitle>
              </CardHeader>
              <CardContent>
                 <div className="text-2xl font-bold text-red-600">
                    {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(totalInvestments)}
                 </div>
              </CardContent>
           </Card>
           <Card>
              <CardHeader className="pb-2">
                 <CardTitle className="text-sm font-medium text-muted-foreground flex items-center justify-between">
                    Lucro Líquido
                    <CircleDollarSign className="h-4 w-4 text-blue-600" />
                 </CardTitle>
              </CardHeader>
              <CardContent>
                 <div className="text-2xl font-bold text-blue-600">
                    {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(netProfit)}
                 </div>
              </CardContent>
           </Card>
        </div>

        {/* Sales History Table */}
        <Card>
          <CardHeader>
            <CardTitle>Histórico de Vendas Recentes</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex justify-center py-10">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Data/Hora</TableHead>
                    <TableHead>Cliente</TableHead>
                    <TableHead className="text-right">Desconto</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sales.map((sale) => (
                    <TableRow key={sale.id}>
                      <TableCell className="font-medium">
                        {format(new Date(sale.created_at), 'dd/MM/yyyy HH:mm', { locale: ptBR })}
                      </TableCell>
                      <TableCell>{sale.cliente || 'Consumidor Final'}</TableCell>
                      <TableCell className="text-right text-red-600">
                        {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(sale.desconto_extra || 0)}
                      </TableCell>
                      <TableCell className="text-right font-bold">
                        {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(sale.total)}
                      </TableCell>
                    </TableRow>
                  ))}
                  {sales.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center py-10 text-muted-foreground">
                        Nenhuma venda registrada.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  )
}
