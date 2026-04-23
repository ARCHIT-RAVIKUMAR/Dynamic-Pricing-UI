import { Injectable, signal, computed, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import {
  PricingData,
  SectionKey,
  SectionViewModel,
  ColumnTier,
  PricingRow,
  CellValue,
  FlatPricingSection,
  FrPricingSection,
  AdditionalCharge,
} from '../models/pricing.model';

const SECTION_LABELS: Record<string, string> = {
  default: 'DEFAULT',
  inserts: 'INSERTS',
  fancy: 'FANCY',
  hi_vis: 'HI VIS',
  reflective: 'REFLECTIVE',
  fancy_inserts: 'FANCY INSERTS',
  fr: 'FR',
};

const SECTION_ORDER: SectionKey[] = ['default', 'inserts', 'fancy', 'hi_vis', 'reflective', 'fancy_inserts', 'fr'];

@Injectable({ providedIn: 'root' })
export class PricingService {
  private http = inject(HttpClient);

  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  private readonly _sections = signal<SectionViewModel[]>([]);
  readonly sections = this._sections.asReadonly();

  readonly expandedSections = signal<Set<SectionKey>>(new Set(['default']));

  readonly dirtyKeys = signal<Set<string>>(new Set());
  readonly hasDirty = computed(() => this.dirtyKeys().size > 0);

  load() {
    this.http.get<PricingData>('/pricing.json').subscribe({
      next: (data) => {
        const rui = data.data.embroidered_specials.rui;
        const globalAdditional = rui.additional_charge;
        const sections: SectionViewModel[] = [];

        for (const key of SECTION_ORDER) {
          if (key === 'fr') {
            sections.push(this.buildFrSection(rui.fr));
          } else {
            const raw = rui[key as keyof typeof rui] as FlatPricingSection | undefined;
            if (raw && 'item_tier' in raw) {
              sections.push(this.buildFlatSection(key as SectionKey, raw, globalAdditional));
            }
          }
        }

        this._sections.set(sections);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Failed to load pricing.json');
        this.loading.set(false);
      },
    });
  }

  private buildFlatSection(
    key: SectionKey,
    raw: FlatPricingSection,
    additionalCharge: AdditionalCharge
  ): SectionViewModel {
    const columns: ColumnTier[] = raw.item_tier.map((v, i) => ({
      id: `${key}_col_${i}`,
      value: v,
    }));

    const priceRow: PricingRow = {
      rowId: `${key}_price`,
      label: 'Price',
      cells: [...raw.price],
    };

    return {
      key,
      label: SECTION_LABELS[key] ?? key.toUpperCase(),
      columns,
      rows: [priceRow],
      discount: raw.discount,
      additionalCharge: key === 'default' ? additionalCharge : undefined,
      isFr: false,
    };
  }

  private buildFrSection(raw: FrPricingSection): SectionViewModel {
    const columns: ColumnTier[] = raw.item_tier.map((v, i) => ({
      id: `fr_col_${i}`,
      value: v,
    }));

    const rows: PricingRow[] = raw.size_tier.map((st) => ({
      rowId: `fr_size_${st.size}`,
      label: String(st.size),
      cells: [...st.price],
    }));

    return {
      key: 'fr',
      label: 'FR',
      columns,
      rows,
      discount: raw.discount,
      additionalCharge: raw.additional_charge,
      isFr: true,
    };
  }

  toggleSection(key: SectionKey) {
    this.expandedSections.update((s) => {
      const next = new Set(s);
      next.has(key) ? next.delete(key) : next.add(key);
      return next;
    });
  }

  isExpanded(key: SectionKey) {
    return this.expandedSections().has(key);
  }

  updateCell(sectionKey: SectionKey, rowId: string, colIdx: number, value: CellValue) {
    this._sections.update((sections) =>
      sections.map((s) => {
        if (s.key !== sectionKey) return s;
        return {
          ...s,
          rows: s.rows.map((r) => {
            if (r.rowId !== rowId) return r;
            const cells = [...r.cells];
            cells[colIdx] = value;
            return { ...r, cells };
          }),
        };
      })
    );
    this.dirtyKeys.update((d) => new Set(d).add(`${sectionKey}:${rowId}:${colIdx}`));
  }

  updateDiscount(sectionKey: SectionKey, value: number) {
    this._sections.update((sections) =>
      sections.map((s) => (s.key === sectionKey ? { ...s, discount: value } : s))
    );
    this.dirtyKeys.update((d) => new Set(d).add(`${sectionKey}:discount`));
  }

  addColumn(sectionKey: SectionKey) {
    this._sections.update((sections) =>
      sections.map((s) => {
        if (s.key !== sectionKey) return s;
        const newCol: ColumnTier = { id: `${sectionKey}_col_${Date.now()}`, value: 0 };
        return {
          ...s,
          columns: [...s.columns, newCol],
          rows: s.rows.map((r) => ({ ...r, cells: [...r.cells, 0] })),
        };
      })
    );
  }

  removeColumn(sectionKey: SectionKey, colIdx: number) {
    this._sections.update((sections) =>
      sections.map((s) => {
        if (s.key !== sectionKey) return s;
        const columns = s.columns.filter((_, i) => i !== colIdx);
        const rows = s.rows.map((r) => ({
          ...r,
          cells: r.cells.filter((_, i) => i !== colIdx),
        }));
        return { ...s, columns, rows };
      })
    );
  }

  updateColumnValue(sectionKey: SectionKey, colIdx: number, value: number) {
    this._sections.update((sections) =>
      sections.map((s) => {
        if (s.key !== sectionKey) return s;
        const columns = s.columns.map((c, i) =>
          i === colIdx ? { ...c, value } : c
        );
        return { ...s, columns };
      })
    );
    this.dirtyKeys.update((d) => new Set(d).add(`${sectionKey}:col:${colIdx}`));
  }

  updateAdditionalChargeField(
    sectionKey: SectionKey,
    chargeKey: string,
    field: string,
    value: number | string
  ) {
    this._sections.update((sections) =>
      sections.map((s) => {
        if (s.key !== sectionKey || !s.additionalCharge) return s;
        const ac = { ...s.additionalCharge } as any;
        if (ac[chargeKey]) {
          ac[chargeKey] = { ...ac[chargeKey], [field]: value };
        }
        return { ...s, additionalCharge: ac };
      })
    );
    this.dirtyKeys.update((d) => new Set(d).add(`${sectionKey}:ac:${chargeKey}`));
  }

  saveAll() {
    this.dirtyKeys.set(new Set());
  }
}