import { Component, input, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PricingService } from '../../services/pricing.service';
import { SectionViewModel, CellValue, SectionKey } from '../../models/pricing.model';

@Component({
  selector: 'app-pricing-section',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './pricing-section.component.html',
  styleUrls: ['./pricing-section.component.scss'],
})
export class PricingSectionComponent {
  readonly section = input.required<SectionViewModel>();
  readonly svc = inject(PricingService);

  readonly editingCell = signal<{ rowId: string; colIdx: number } | null>(null);
  readonly editingCellValue = signal<string>('');
  readonly editingColIdx = signal<number | null>(null);
  readonly editingColValue = signal<string>('');
  readonly editingDiscount = signal(false);
  readonly discountValue = signal(0);

  get key(): SectionKey { return this.section().key; }
  get expanded(): boolean { return this.svc.isExpanded(this.key); }

  toggle() { this.svc.toggleSection(this.key); }

  startCellEdit(rowId: string, colIdx: number, current: CellValue) {
    this.editingCell.set({ rowId, colIdx });
    this.editingCellValue.set(String(current));
  }

  commitCellEdit() {
    const cell = this.editingCell();
    if (!cell) return;
    const raw = this.editingCellValue().trim();
    const num = parseFloat(raw);
    const value: CellValue = isNaN(num) ? raw : num;
    this.svc.updateCell(this.key, cell.rowId, cell.colIdx, value);
    this.editingCell.set(null);
  }

  cancelCellEdit() { this.editingCell.set(null); }

  isCellEditing(rowId: string, colIdx: number) {
    const c = this.editingCell();
    return c?.rowId === rowId && c?.colIdx === colIdx;
  }

  onCellKey(e: KeyboardEvent) {
    if (e.key === 'Enter') this.commitCellEdit();
    if (e.key === 'Escape') this.cancelCellEdit();
  }

  startColEdit(idx: number, current: number) {
    this.editingColIdx.set(idx);
    this.editingColValue.set(String(current));
  }

  commitColEdit() {
    const idx = this.editingColIdx();
    if (idx === null) return;
    const val = parseFloat(this.editingColValue());
    if (!isNaN(val)) this.svc.updateColumnValue(this.key, idx, val);
    this.editingColIdx.set(null);
  }

  onColKey(e: KeyboardEvent) {
    if (e.key === 'Enter') this.commitColEdit();
    if (e.key === 'Escape') this.editingColIdx.set(null);
  }

  isColEditing(idx: number) { return this.editingColIdx() === idx; }

  addColumn() { this.svc.addColumn(this.key); }
  removeColumn(idx: number) { this.svc.removeColumn(this.key, idx); }

  startDiscountEdit() {
    this.discountValue.set(this.section().discount);
    this.editingDiscount.set(true);
  }

  commitDiscount() {
    this.svc.updateDiscount(this.key, this.discountValue());
    this.editingDiscount.set(false);
  }

  formatCell(val: CellValue): string {
    if (typeof val === 'string') return val;
    return val.toFixed(2);
  }

  isSpecialCell(val: CellValue): boolean {
    return typeof val === 'string';
  }

  get additionalCharge() { return this.section().additionalCharge; }

  acEntries() {
    const ac = this.additionalCharge;
    if (!ac) return [];
    return Object.entries(ac);
  }

  acLabel(key: string): string {
    return key.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  }

  acDisplay(key: string, val: any): { type: 'price' | 'percentage' | 'tiered' | 'complex'; display: string } {
    if (val?.price !== undefined && typeof val.price === 'number') {
      return { type: 'price', display: `$${val.price}` };
    }
    if (val?.percentage !== undefined && typeof val.percentage === 'number') {
      return { type: 'percentage', display: `${val.percentage}%` };
    }
    if (val?.price !== undefined && Array.isArray(val.price)) {
      return { type: 'tiered', display: val.price.join(' / ') };
    }
    if (val?.size_tier && val?.percentage) {
      return { type: 'complex', display: `Tiered (${val.percentage.join(' / ')}%)` };
    }
    if (val?.over !== undefined) {
      return { type: 'complex', display: `Over ${val.over}: $${val.price} / ${val.every}` };
    }
    return { type: 'complex', display: JSON.stringify(val) };
  }

  updateSimplePrice(chargeKey: string, field: 'price' | 'percentage', event: Event) {
    const val = parseFloat((event.target as HTMLInputElement).value);
    if (!isNaN(val)) {
      this.svc.updateAdditionalChargeField(this.key, chargeKey, field, val);
    }
  }
}