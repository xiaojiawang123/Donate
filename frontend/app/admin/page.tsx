import AdminGuard from '@/components/admin/AdminGuard'
import AdminDashboard from '@/components/admin/page'

export default function AdminPage() {
  return (
    <AdminGuard>
      <AdminDashboard />
    </AdminGuard>
  )
}
