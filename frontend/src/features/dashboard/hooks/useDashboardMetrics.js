import { useQuery } from '@tanstack/react-query';
import { dashboardApi } from '../services/dashboard.api.js';

/**
 * Loads dashboard summary KPIs and daily query timeseries.
 * @param {'7d'|'14d'|'30d'} range
 */
export function useDashboardMetrics(range = '14d') {
  const summaryQuery = useQuery({
    queryKey: ['admin-metrics-summary'],
    queryFn: () => dashboardApi.getSummary(),
  });

  const timeseriesQuery = useQuery({
    queryKey: ['admin-metrics-timeseries', range],
    queryFn: () => dashboardApi.getTimeseries(range),
  });

  return {
    summary: summaryQuery.data?.summary || null,
    series: timeseriesQuery.data?.series || [],
    isLoading: summaryQuery.isLoading || timeseriesQuery.isLoading,
    isError: summaryQuery.isError || timeseriesQuery.isError,
  };
}
