import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';
import App from '../App';
import { AppServiceError } from '../domain/types';
import {
  LocalSandboxVaultService,
  SANDBOX_TRIAL_ACCOUNTS,
} from '../services/sandbox/localSandboxVaultService';

function createValidPdf(name = 'team-presentation.pdf') {
  const bytes = new TextEncoder().encode('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF');
  return new File([bytes], name, { type: 'application/pdf' });
}

describe('End-to-End Acceptance Journeys & Accessibility', () => {
  it('completes the full Shahad -> Nour -> Ghadeer -> Revoke -> Admin workflow', async () => {
    const service = new LocalSandboxVaultService({ persist: false });
    const shahad = SANDBOX_TRIAL_ACCOUNTS[0]!;
    const nour = SANDBOX_TRIAL_ACCOUNTS[1]!;
    const ghadeer = SANDBOX_TRIAL_ACCOUNTS[2]!;
    const admin = SANDBOX_TRIAL_ACCOUNTS[3]!;

    // 1. Shahad logs in via UI and uploads a PDF
    window.history.pushState({}, '', '/login');
    const user = userEvent.setup();
    const firstRender = render(<App serviceOverride={service} initialLocale="ar" />);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'تسجيل الدخول' })).toBeInTheDocument();
    });

    // Accessibility check on Login page
    const loginAxe = await axe(firstRender.container);
    expect(loginAxe.violations).toHaveLength(0);

    await user.type(screen.getByLabelText('البريد الإلكتروني'), shahad.email);
    await user.type(screen.getByLabelText('كلمة المرور'), shahad.password);
    await user.click(screen.getByTestId('login-submit'));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'ملفاتي' })).toBeInTheDocument();
    });

    const pdf = createValidPdf('cloud-project.pdf');
    const input = screen.getByTestId('pdf-file-input') as HTMLInputElement;
    await user.upload(input, pdf);

    await waitFor(() => {
      expect(screen.getAllByText('cloud-project.pdf').length).toBeGreaterThan(0);
    });
    expect(screen.getByTestId('my-files-count')).toHaveTextContent('1');

    // Verify Shahad's uploaded file exists on service layer (cross-device persistence)
    const shahadFiles = await service.listMyFiles();
    expect(shahadFiles).toHaveLength(1);
    const uploadedFile = shahadFiles[0]!;

    // 2. Nour logs in before sharing -> sees empty state
    await service.signOut();
    await service.signIn(nour.email, nour.password);
    expect(await service.listSharedWithMe()).toHaveLength(0);

    // 3. Shahad shares with Nour
    await service.signOut();
    await service.signIn(shahad.email, shahad.password);
    const shareRecord = await service.shareFileByEmail(uploadedFile.id, nour.email);
    expect(shareRecord.recipientEmail).toBe(nour.email);

    // 4. Nour sees file in Shared with Me & can download
    await service.signOut();
    await service.signIn(nour.email, nour.password);
    const nourShared = await service.listSharedWithMe();
    expect(nourShared).toHaveLength(1);
    expect(nourShared[0]!.ownerName).toBe('شهد');
    await expect(service.downloadFile(uploadedFile.id, uploadedFile.fileName)).resolves.toBeUndefined();

    // 5. Ghadeer tries to open protected file page -> "ما عندك صلاحية" & download rejected
    await service.signOut();
    await service.signIn(ghadeer.email, ghadeer.password);
    const ghadeerAccess = await service.checkFileAccess(uploadedFile.id);
    expect(ghadeerAccess.status).toBe('denied');
    await expect(service.downloadFile(uploadedFile.id, uploadedFile.fileName)).rejects.toBeInstanceOf(
      AppServiceError
    );

    // Verify UI renders "ما عندك صلاحية" for Ghadeer
    firstRender.unmount();
    window.history.pushState({}, '', `/files/${uploadedFile.id}`);
    const ghadeerRender = render(<App serviceOverride={service} initialLocale="ar" />);
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'ما عندك صلاحية' })).toBeInTheDocument();
    });
    const deniedAxe = await axe(ghadeerRender.container);
    expect(deniedAxe.violations).toHaveLength(0);
    ghadeerRender.unmount();

    // 6. Shahad revokes Nour's share -> Nour rejected, Shahad still has file
    await service.signOut();
    await service.signIn(shahad.email, shahad.password);
    await service.revokeShare(shareRecord.shareId);
    expect(await service.listMyFiles()).toHaveLength(1);

    await service.signOut();
    await service.signIn(nour.email, nour.password);
    expect(await service.listSharedWithMe()).toHaveLength(0);
    await expect(service.downloadFile(uploadedFile.id, uploadedFile.fileName)).rejects.toBeInstanceOf(
      AppServiceError
    );

    // Student cannot call admin summary
    await expect(service.getAdminDashboardSummary()).rejects.toBeInstanceOf(AppServiceError);

    // 7. Admin views Company Dashboard -> counts & bytes match, ZERO filenames exposed
    await service.signOut();
    await service.signIn(admin.email, admin.password);
    const summary = await service.getAdminDashboardSummary();
    expect(summary.studentCount).toBe(3);
    expect(summary.totalFilesCount).toBe(1);
    expect(summary.totalBytesUsed).toBe(pdf.size);
    expect(JSON.stringify(summary)).not.toContain('cloud-project.pdf');

    window.history.pushState({}, '', '/admin');
    const adminRender = render(<App serviceOverride={service} initialLocale="ar" />);
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'لوحة الشركة' })).toBeInTheDocument();
      expect(screen.getByTestId('admin-student-count')).toHaveTextContent('3');
    });
    expect(adminRender.container.textContent).not.toContain('cloud-project.pdf');
    const adminAxe = await axe(adminRender.container);
    expect(adminAxe.violations).toHaveLength(0);
    adminRender.unmount();
  });

  it('switches cleanly between Arabic RTL and English LTR while preserving route', async () => {
    const service = new LocalSandboxVaultService({ persist: false });
    window.history.pushState({}, '', '/login');
    const user = userEvent.setup();

    render(<App serviceOverride={service} initialLocale="ar" />);
    await waitFor(() => {
      expect(document.documentElement.dir).toBe('rtl');
      expect(document.documentElement.lang).toBe('ar');
    });

    await user.click(screen.getByTestId('language-switcher'));
    await waitFor(() => {
      expect(document.documentElement.dir).toBe('ltr');
      expect(document.documentElement.lang).toBe('en');
      expect(screen.getByRole('heading', { name: 'Sign In' })).toBeInTheDocument();
    });
  });
});
