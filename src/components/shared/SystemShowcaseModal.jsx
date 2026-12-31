import { useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from '@/components/ui/dialog';
import { ErpFlowShowcase } from './ErpFlowShowcase';
import { stopSpeaking } from '@/lib/soundEngine';
import { useTranslation } from '@/i18n';

export function SystemShowcaseModal({ open, onOpenChange }) {
  const { language } = useTranslation();

  useEffect(() => {
    if (!open) {
      stopSpeaking();
    }
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl bg-drafting-dark border-white/15 text-white p-5 sm:p-7 shadow-2xl">
        <DialogTitle className="sr-only">
          {language === 'en' ? 'NEXORA ERP Story Tour' : 'Cerita Alur NEXORA ERP'}
        </DialogTitle>
        {open && <ErpFlowShowcase compact />}
      </DialogContent>
    </Dialog>
  );
}
