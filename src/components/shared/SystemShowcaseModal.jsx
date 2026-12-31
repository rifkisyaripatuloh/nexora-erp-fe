import {
  Dialog,
  DialogContent,
  DialogTitle,
} from '@/components/ui/dialog';
import { ErpFlowShowcase } from './ErpFlowShowcase';
import { useTranslation } from '@/i18n';

export function SystemShowcaseModal({ open, onOpenChange }) {
  const { language } = useTranslation();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl bg-drafting-dark border-white/15 text-white p-6 sm:p-8 shadow-2xl">
        <DialogTitle className="sr-only">
          {language === 'en' ? 'NEXORA ERP Architecture Tour' : 'Tur Arsitektur NEXORA ERP'}
        </DialogTitle>
        <ErpFlowShowcase compact />
      </DialogContent>
    </Dialog>
  );
}
