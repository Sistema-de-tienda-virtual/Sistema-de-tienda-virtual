import { api } from '../api/cliente'
import type { DashboardData } from '../types/reports'
import type { EmployeeSummary } from '../types/employee'

export const dashboardService = {
  admin() { return api.get<DashboardData>('/dashboard/admin') },
  employee() { return api.get<EmployeeSummary>('/dashboard/employee') },
}
