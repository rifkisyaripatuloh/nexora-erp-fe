import { describe, expect, it, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { TooltipProvider } from '@/components/ui/tooltip';
import { queryClient } from '@/lib/queryClient';
import { hasPermission, PERMISSIONS } from '@/config/permissions';
import { translate } from '@/i18n';
import { formatCurrency } from '@/lib/formatters';
import { useUiStore } from '@/stores/uiStore';
import { useAuthStore } from '@/features/auth/stores/authStore';
import LoginPage from '@/features/auth/pages/LoginPage';
import { ErpFlowShowcase } from '@/components/shared/ErpFlowShowcase';
import { NexoraPreloader } from '@/components/shared/NexoraPreloader';

function renderWithProviders(ui) {
  return render(
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <MemoryRouter>{ui}</MemoryRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

describe('NEXORA ERP Core', () => {
  beforeEach(() => {
    useUiStore.getState().setLanguage('id');
    useAuthStore.getState().clearAuth();
  });

  it('defaults to Bahasa Indonesia and switches cleanly to English', () => {
    expect(translate('id', 'nav.dashboard')).toBe('Dasbor Eksekutif');
    expect(translate('en', 'nav.dashboard')).toBe('Executive Dashboard');
    expect(translate('id', 'common.showingRange', { from: 1, to: 10, total: 50 })).toBe(
      'Menampilkan 1-10 dari 50 data'
    );
  });

  it('enforces RBAC permissions correctly', () => {
    const superAdmin = { role: 'SUPER_ADMIN', permissions: [] };
    const financeUser = {
      role: 'FINANCE',
      permissions: [PERMISSIONS.DASHBOARD_READ, PERMISSIONS.FINANCE_READ],
    };

    expect(hasPermission(superAdmin, PERMISSIONS.SETTINGS_WRITE)).toBe(true);
    expect(hasPermission(financeUser, PERMISSIONS.FINANCE_READ)).toBe(true);
    expect(hasPermission(financeUser, PERMISSIONS.HR_WRITE)).toBe(false);
    expect(hasPermission(null, PERMISSIONS.DASHBOARD_READ)).toBe(false);
  });

  it('formats IDR currency properly', () => {
    const formatted = formatCurrency(1500000, 'id', 'IDR');
    expect(formatted).toContain('1.500.000');
  });

  it('renders LoginPage in Bahasa Indonesia and validates required fields', async () => {
    renderWithProviders(<LoginPage />);
    expect(screen.getByText('Selamat Datang di NEXORA ERP')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Masuk ke Sistem' }));
    expect(await screen.findByText('Field ini wajib diisi')).toBeInTheDocument();
  });

  it('renders ErpFlowShowcase scenario story, switches scenes, and toggles sound', () => {
    renderWithProviders(<ErpFlowShowcase />);
    expect(screen.getByText('EP. 01 // DRAMA KANTOR 16:45')).toBeInTheDocument();
    expect(screen.getAllByText('Budi').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('Tegang')).toBeInTheDocument();
    expect(screen.getByText('Satu Sumber Kebenaran Data')).toBeInTheDocument();

    // Toggle voice/sound button safely in jsdom
    const soundBtn = screen.getByRole('button', { name: /Putar Suara/i });
    fireEvent.click(soundBtn);
    expect(screen.getByRole('button', { name: /Suara Aktif/i })).toBeInTheDocument();

    // Switch to Keuangan scene (Siti)
    fireEvent.click(screen.getByRole('button', { name: /05 Keuangan/i }));
    expect(screen.getAllByText('Siti').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('Jurnal Double-Entry Terkunci')).toBeInTheDocument();
  });

  it('renders NexoraPreloader with skip action', () => {
    renderWithProviders(<NexoraPreloader duration={5000} />);
    expect(screen.getByRole('status', { name: 'Loading NEXORA ERP' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Lewati' })).toBeInTheDocument();
  });
});
